# dsh-bankrec

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**Plugin local de conciliação bancária para DeepSeek Harness: importa extratos CSV, CAMT.053/054/056 e MT940, faz conciliação 1:1 (valor exato, janela ≤3 dias), valida saldos CAMT e exporta planilha Excel de 3 abas (`Bank / GL / Matches`).**

![Cartão de resultado dsh-bankrec](docs/assets/dsh-bankrec-tool-card-2026-12-13.png)

## Visão geral

`dsh-bankrec` importa extratos bancários (CSV, ISO 20022 CAMT.053/054/056, SWIFT MT940) e razão contábil CSV para armazenamento local em centavos inteiros com hash SHA-256. Realiza conciliação 1:1 por valor exato e diferença de data ≤3 dias, lista pendências, verifica `opening + entries = closing` em arquivos CAMT e exporta papel de trabalho `.xlsx` (`Bank`, `GL`, `Matches`) sem rede nem alteração dos arquivos originais.

> **Aviso de status**: atualmente em estágio `alpha` com amostras sintéticas públicas; não contém dados reais de clientes.

## Início rápido

1. Instale o plugin:

```sh
dsh plugin --profile <profile> add dsh-bankrec
```

2. Verifique o registro e execute a amostra incluída:

```sh
# macOS / Linux
dsh --profile <profile> --dump-config | grep dsh-bankrec
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-bankrec

node samples/quickstart/run.mjs
```

3. Envie o comando de exemplo no chat:

```text
帮我用自带样例跑一次银行流水对账，告诉我匹配了几笔、还有哪几笔没对上，并导出三张表的底稿。
```

![Saída do início rápido dsh-bankrec](docs/assets/quickstart.png)

Para desinstalar, execute `dsh plugin --profile <profile> remove dsh-bankrec`.

## Recursos principais

- **Ingestão multiformato**: importa CSV, CAMT.053, CAMT.054 e MT940 em centavos inteiros com hash SHA-256.
- **Conciliação exata 1:1 e pendências**: `bankrec_match` combina banco e razão por `amount_cents` idêntico dentro de ±3 dias e retorna itens em aberto.
- **Saldo CAMT, IBAN e CAMT.056**: verifica `opening + entries = closing`, valida IBAN (ISO 13616 mod-97) e lista pedidos CAMT.056 em modo somente leitura.
- **Planilha Excel de 3 abas**: `bankrec_export` grava `$DSH_HOME/storages/dsh-bankrec/exports/<account>-<period>.xlsx`.

## Como funciona

![Diagrama de fluxo dsh-bankrec](docs/assets/dsh-bankrec-flow-v5-light.svg)

Lançamentos bancários e do razão são gravados em tabelas locais `transactions`. A etapa de conciliação consome pares 1:1 por valor exato e diferença ≤3 dias em `matches`, mantendo exceções como itens abertos antes da verificação CAMT e exportação `.xlsx`.

## Comandos, ferramentas e interface

| Ferramenta | Risco | Finalidade |
| --- | --- | --- |
| `bankrec_ingest` | R1 escrita local | Importa CSV bancário ou do razão (`date,amount[,reference]`) |
| `bankrec_ingest_camt` | R1 escrita local | Importa extratos XML CAMT.053 |
| `bankrec_ingest_camt054` | R1 escrita local | Importa avisos CAMT.054 |
| `bankrec_ingest_mt940` | R1 escrita local | Importa extratos SWIFT MT940 |
| `bankrec_match` | R1 escrita local | Concilia 1:1 (valor exato, ≤3 dias) e lista pendências |
| `bankrec_reconcile_camt` | R0 somente leitura | Valida saldo inicial + lançamentos = saldo final CAMT |
| `bankrec_export` | R1 escrita local | Exporta `.xlsx` de 3 abas (`Bank` / `GL` / `Matches`) |
| `bankrec_iban_check` | R0 somente leitura | Valida IBAN conforme ISO 13616 (mod-97) |
| `bankrec_camt056_list` | R0 somente leitura | Lista pedidos de cancelamento CAMT.056 sem executá-los |

## Configuração

Nenhuma chave Schemastery é exigida. Consulte [docs/configuration.md](docs/configuration.md) para `DSH_BANKREC_HOME` e detalhes de formato.

```yaml
- insert:
    - id: dsh-bankrec
      name: dsh-bankrec
```

## Limites de segurança, permissões e limitações conhecidas

- **Totalmente offline**: zero chamadas HTTP, DNS ou WebSocket; não conecta a bancos, ERPs nem nuvem e nunca altera arquivos de origem.
- **Limite de armazenamento**: grava apenas em `$DSH_HOME/storages/dsh-bankrec` (substituível por `DSH_BANKREC_HOME`).
- **Escopo**: apoio local à preparação de papéis de trabalho; não lança ajustes nem substitui parecer de auditoria.

## Compatibilidade

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0` (compatível com modo PTC padrão `0.4.1-alpha.1`)
- **Node.js**: `^24.22.3 || >=26.13.1`
- **Dependências de execução**: `fast-xml-parser`, `fflate`, `zod`

## Extensões e uso avançado

Defina `DSH_BANKREC_HOME` para isolar diretórios de teste e execute `node scripts/acceptance.mjs` para validar as 11 verificações de aceitação públicas/sintéticas.

## FAQ

- **Por que dois lançamentos com o mesmo valor não foram conciliados?**
  `bankrec_match` exige `amount_cents` idêntico e diferença ≤3 dias; diferença de 1 centavo ou >3 dias vai para pendências.
- **`bankrec_camt056_list` executa cancelamentos bancários?**
  Não. É uma ferramenta R0 somente leitura que apenas lista solicitações de cancelamento.
- **O que é necessário em arquivos CAMT com múltiplas contas?**
  Informe `account_id` explicitamente ao chamar `bankrec_reconcile_camt`.

## Ecossistema e interoperabilidade

Parte da linha financeira local PerryLink junto a `dsh-ap-three-way`, `dsh-ar-aging`, `dsh-ar-collection` e `dsh-finclose-workbench`. Catálogo completo em [docs/family.md](docs/family.md).

## Desenvolvimento e licença

- Verificação local: `pnpm run check` (`lint`, `typecheck`, `test`, `check:readmes`, `gate:sku06`)
- Licença: Apache-2.0 (ver [LICENSE](LICENSE))
