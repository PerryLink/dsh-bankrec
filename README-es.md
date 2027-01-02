# dsh-bankrec

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**Plugin local de conciliación bancaria para DeepSeek Harness: importa extractos CSV, CAMT.053/054/056 y MT940, concilia 1:1 por importe exacto y margen ≤3 días, valida saldos CAMT y exporta un libro Excel de 3 hojas (`Bank / GL / Matches`).**

![Tarjeta de resultado dsh-bankrec](docs/assets/dsh-bankrec-tool-card-2026-12-13.png)

## Descripción general

`dsh-bankrec` importa extractos bancarios (CSV, ISO 20022 CAMT.053/054/056, SWIFT MT940) y libros mayores CSV en un almacenamiento local usando céntimos enteros y hashes SHA-256. Concilia 1:1 por importe exacto y diferencia de fechas ≤3 días, lista partidas pendientes, verifica la identidad saldo inicial + movimientos = saldo final en CAMT y exporta un papel de trabajo `.xlsx` (`Bank`, `GL`, `Matches`) sin conexión a red ni modificación de archivos fuente.

> **Aviso de estado**: Actualmente en fase `alpha` sobre muestras sintéticas públicas; no contiene datos reales de clientes.

## Inicio rápido

1. Instala el plugin:

```sh
dsh plugin --profile <profile> add dsh-bankrec
```

2. Verifica el registro y ejecuta la muestra incluida:

```sh
# macOS / Linux
dsh --profile <profile> --dump-config | grep dsh-bankrec
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-bankrec

node samples/quickstart/run.mjs
```

3. Envía el comando de ejemplo en el chat:

```text
帮我用自带样例跑一次银行流水对账，告诉我匹配了几笔、还有哪几笔没对上，并导出三张表的底稿。
```

![Salida de inicio rápido dsh-bankrec](docs/assets/quickstart.png)

Para desinstalar, ejecuta `dsh plugin --profile <profile> remove dsh-bankrec`.

## Capacidades principales

- **Ingesta multiformato**: importa CSV, CAMT.053, CAMT.054 y MT940 en céntimos enteros con hash SHA-256.
- **Conciliación exacta 1:1 y partidas abiertas**: `bankrec_match` empareja banco y mayor por `amount_cents` idéntico dentro de ±3 días y devuelve las filas no conciliadas.
- **Validación CAMT, IBAN y CAMT.056**: comprueba `opening + entries = closing`, valida IBAN según ISO 13616 (mod-97) y lista solicitudes CAMT.056 en solo lectura.
- **Papel de trabajo Excel de 3 hojas**: `bankrec_export` genera `$DSH_HOME/storages/dsh-bankrec/exports/<account>-<period>.xlsx`.

## Cómo funciona

![Diagrama de flujo dsh-bankrec](docs/assets/dsh-bankrec-flow-v5-light.svg)

Los movimientos bancarios y del libro mayor se guardan en tablas locales `transactions`. La fase de conciliación empareja 1:1 por importe exacto y diferencia ≤3 días en `matches`, dejando las diferencias como pendientes antes de validar saldos CAMT y exportar el archivo `.xlsx`.

## Comandos, herramientas e interfaz

| Herramienta | Riesgo | Propósito |
| --- | --- | --- |
| `bankrec_ingest` | R1 escritura local | Importa CSV de banco o mayor (`date,amount[,reference]`) |
| `bankrec_ingest_camt` | R1 escritura local | Importa extractos XML CAMT.053 |
| `bankrec_ingest_camt054` | R1 escritura local | Importa avisos de cargo/abono CAMT.054 |
| `bankrec_ingest_mt940` | R1 escritura local | Importa extractos SWIFT MT940 |
| `bankrec_match` | R1 escritura local | Concilia 1:1 (importe exacto, ≤3 días) y devuelve pendientes |
| `bankrec_reconcile_camt` | R0 solo lectura | Verifica saldo inicial + movimientos = saldo final en CAMT |
| `bankrec_export` | R1 escritura local | Exporta libro `.xlsx` de 3 hojas (`Bank` / `GL` / `Matches`) |
| `bankrec_iban_check` | R0 solo lectura | Valida códigos IBAN según ISO 13616 (mod-97) |
| `bankrec_camt056_list` | R0 solo lectura | Lista solicitudes de cancelación CAMT.056 sin ejecutarlas |

## Configuración

No requiere claves de configuración Schemastery. Consulta [docs/configuration.md](docs/configuration.md) para `DSH_BANKREC_HOME` y formatos de entrada.

```yaml
- insert:
    - id: dsh-bankrec
      name: dsh-bankrec
```

## Límites de seguridad, permisos y limitaciones conocidas

- **Estrictamente sin conexión**: cero llamadas HTTP, DNS o WebSocket; nunca se conecta a bancos, ERP ni nube, y jamás modifica archivos fuente.
- **Límite de almacenamiento**: solo escribe en `$DSH_HOME/storages/dsh-bankrec` (configurable mediante `DSH_BANKREC_HOME`).
- **Alcance**: preparación local de papeles de trabajo; no contabiliza ajustes ni sustituye la revisión de auditoría.

## Compatibilidad

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0` (compatible con modo PTC predeterminado `0.4.1-alpha.1`)
- **Node.js**: `^24.22.3 || >=26.13.1`
- **Dependencias en tiempo de ejecución**: `fast-xml-parser`, `fflate`, `zod`

## Extensiones y uso avanzado

Define `DSH_BANKREC_HOME` para aislar entornos de prueba y ejecuta `node scripts/acceptance.mjs` para correr las 11 comprobaciones de aceptación públicas/sintéticas.

## FAQ

- **¿Por qué dos apuntes con el mismo importe no se conciliaron?**
  `bankrec_match` exige `amount_cents` idéntico y diferencia ≤3 días; 1 céntimo de diferencia o >3 días pasa a partidas pendientes.
- **¿`bankrec_camt056_list` ejecuta cancelaciones bancarias?**
  No. Es una herramienta R0 de solo lectura que únicamente lista las solicitudes de cancelación.
- **¿Qué se requiere al conciliar un archivo CAMT con varias cuentas?**
  Pasa `account_id` explícitamente a `bankrec_reconcile_camt`.

## Ecosistema e interoperabilidad

Forma parte de la familia financiera local PerryLink junto a `dsh-ap-three-way`, `dsh-ar-aging`, `dsh-ar-collection` y `dsh-finclose-workbench`. Catálogo completo en [docs/family.md](docs/family.md).

## Desarrollo y licencia

- Verificación local: `pnpm run check` (`lint`, `typecheck`, `test`, `check:readmes`, `gate:sku06`)
- Licencia: Apache-2.0 (ver [LICENSE](LICENSE))
