# dsh-bankrec

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**Plugin local de rapprochement bancaire pour DeepSeek Harness : importe CSV, CAMT.053/054/056 et MT940, effectue un lettrage 1:1 (montant exact, écart ≤3 jours), vérifie les soldes CAMT et exporte un classeur Excel à 3 onglets (`Bank / GL / Matches`).**

![Carte résultat dsh-bankrec](docs/assets/dsh-bankrec-tool-card-2026-12-13.png)

## Présentation

`dsh-bankrec` importe les relevés bancaires (CSV, ISO 20022 CAMT.053/054/056, SWIFT MT940) et les grands livres CSV en stockage local avec montants en centimes entiers et empreintes SHA-256. Il réalise un rapprochement 1:1 à montant identique et écart ≤3 jours, liste les suspens, vérifie l'identité solde initial + écritures = solde final CAMT et exporte un fichier `.xlsx` (`Bank`, `GL`, `Matches`) sans réseau ni modification des fichiers sources.

> **Statut** : actuellement en `alpha` sur jeux synthétiques publics ; ne contient aucune donnée client réelle.

## Démarrage rapide

1. Installez le plugin :

```sh
dsh plugin --profile <profile> add dsh-bankrec
```

2. Vérifiez l'enregistrement et exécutez l'échantillon fourni :

```sh
# macOS / Linux
dsh --profile <profile> --dump-config | grep dsh-bankrec
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-bankrec

node samples/quickstart/run.mjs
```

3. Lancez la requête d'exemple dans le chat :

```text
帮我用自带样例跑一次银行流水对账，告诉我匹配了几笔、还有哪几笔没对上，并导出三张表的底稿。
```

![Sortie démarrage rapide dsh-bankrec](docs/assets/quickstart.png)

Pour désinstaller : `dsh plugin --profile <profile> remove dsh-bankrec`.

## Fonctionnalités clés

- **Ingestion multiformat** : importe CSV, CAMT.053, CAMT.054 et MT940 en centimes entiers avec hachage SHA-256.
- **Lettrage exact 1:1 et suspens** : `bankrec_match` apparie banque et grand livre sur `amount_cents` identique à ±3 jours et retourne les lignes non lettrées.
- **Contrôle CAMT, IBAN et CAMT.056** : vérifie `opening + entries = closing`, valide les IBAN selon ISO 13616 (mod-97) et liste les demandes CAMT.056 en lecture seule.
- **Feuille de travail Excel à 3 onglets** : `bankrec_export` produit `$DSH_HOME/storages/dsh-bankrec/exports/<account>-<period>.xlsx`.

## Fonctionnement

![Schéma de flux dsh-bankrec](docs/assets/dsh-bankrec-flow-v5-light.svg)

Les lignes bancaires et comptables sont enregistrées localement dans `transactions`. Le rapprochement consomme les paires 1:1 à montant identique et écart ≤3 jours dans `matches`, laissant les écarts en suspens avant contrôle de solde CAMT et export `.xlsx`.

## Commandes, outils et interface

| Outil | Risque | Rôle |
| --- | --- | --- |
| `bankrec_ingest` | R1 écriture locale | Importe un CSV bancaire ou comptable (`date,amount[,reference]`) |
| `bankrec_ingest_camt` | R1 écriture locale | Importe les écritures XML CAMT.053 |
| `bankrec_ingest_camt054` | R1 écriture locale | Importe les avis débit/crédit CAMT.054 |
| `bankrec_ingest_mt940` | R1 écriture locale | Importe les relevés SWIFT MT940 |
| `bankrec_match` | R1 écriture locale | Effectue le lettrage 1:1 (montant exact, ≤3 jours) et liste les suspens |
| `bankrec_reconcile_camt` | R0 lecture seule | Vérifie solde initial + écritures = solde final CAMT |
| `bankrec_export` | R1 écriture locale | Exporte le classeur `.xlsx` (`Bank` / `GL` / `Matches`) |
| `bankrec_iban_check` | R0 lecture seule | Valide un IBAN selon ISO 13616 (mod-97) |
| `bankrec_camt056_list` | R0 lecture seule | Liste les demandes d'annulation CAMT.056 sans les exécuter |

## Configuration

Aucune clé de configuration Schemastery n'est requise. Voir [docs/configuration.md](docs/configuration.md) pour `DSH_BANKREC_HOME` et les formats d'entrée.

```yaml
- insert:
    - id: dsh-bankrec
      name: dsh-bankrec
```

## Limites de sécurité, permissions et restrictions connues

- **Strictement hors ligne** : zéro appel HTTP, DNS ou WebSocket ; aucune connexion banque/ERP/cloud et aucune altération des fichiers sources.
- **Périmètre disque** : écrit uniquement dans `$DSH_HOME/storages/dsh-bankrec` (modifiable via `DSH_BANKREC_HOME`).
- **Portée** : préparation locale de feuilles de travail ; ne passe pas d'écritures de régularisation et ne remplace pas un audit.

## Compatibilité

- **DeepSeek Harness** : `>=0.4.0-rc.1 <0.5.0-0` (compatible avec le mode PTC par défaut `0.4.1-alpha.1`)
- **Node.js** : `^24.22.3 || >=26.13.1`
- **Dépendances d'exécution** : `fast-xml-parser`, `fflate`, `zod`

## Extensions et usage avancé

Définissez `DSH_BANKREC_HOME` pour isoler les tests et exécutez `node scripts/acceptance.mjs` pour lancer les 11 contrôles d'acceptation publics/synthétiques.

## FAQ

- **Pourquoi deux écritures de même montant n'ont-elles pas été rapprochées ?**
  `bankrec_match` exige un `amount_cents` strictement identique et un écart ≤3 jours ; 1 centime ou >3 jours renvoie en suspens.
- **`bankrec_camt056_list` exécute-t-il des annulations bancaires ?**
  Non. C'est un outil R0 en lecture seule qui se limite à lister les demandes.
- **Que faire pour un fichier CAMT multi-comptes ?**
  Passez explicitement `account_id` à `bankrec_reconcile_camt`.

## Écosystème et interopérabilité

Fait partie de la gamme finance locale PerryLink avec `dsh-ap-three-way`, `dsh-ar-aging`, `dsh-ar-collection` et `dsh-finclose-workbench`. Catalogue complet dans [docs/family.md](docs/family.md).

## Développement et licence

- Vérification locale : `pnpm run check` (`lint`, `typecheck`, `test`, `check:readmes`, `gate:sku06`)
- Licence : Apache-2.0 (voir [LICENSE](LICENSE))
