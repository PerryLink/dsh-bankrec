# dsh-bankrec

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**DeepSeek Harness के लिए स्थानीय-मात्र बैंक स्टेटमेंट मिलान प्लगइन: CSV, CAMT.053/054/056 और MT940 आयात करता है, सटीक राशि व ≤3-दिन की अवधि में 1:1 मिलान करता है, CAMT बैलेंस जांचता है और `Bank / GL / Matches` की 3-शीट Excel वर्कशीट निर्यात करता है।**

![dsh-bankrec टूल परिणाम कार्ड](docs/assets/dsh-bankrec-tool-card-2026-12-13.png)

## परिचय

`dsh-bankrec` बैंक स्टेटमेंट (CSV, ISO 20022 CAMT.053/054/056, SWIFT MT940) और जनरल लेजर CSV को स्थानीय स्टोरेज में पूर्णांक सेंट और SHA-256 हैश के साथ संग्रहित करता है। यह समान राशि व ±3 दिन के भीतर 1:1 मिलान करता है, असंगत पंक्तियां दिखाता है, CAMT प्रारंभिक + प्रविष्टियां = अंतिम शेष सत्यापित करता है और 3-शीट `.xlsx` वर्कपेपर निर्यात करता है—पूरी तरह ऑफ़लाइन।

> **स्थिति सूचना**: वर्तमान में सार्वजनिक सिंथेटिक नमूनों पर सत्यापित `alpha` चरण में है; इसमें कोई वास्तविक ग्राहक डेटा नहीं है।

## त्वरित शुरुआत

1. प्लगइन इंस्टॉल करें:

```sh
dsh plugin --profile <profile> add dsh-bankrec
```

2. पंजीकरण जांचें और अंतर्निहित क्विकस्टार्ट चलाएं:

```sh
# macOS / Linux
dsh --profile <profile> --dump-config | grep dsh-bankrec
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-bankrec

node samples/quickstart/run.mjs
```

3. चैट में नमूना प्रॉम्प्ट भेजें:

```text
帮我用自带样例跑一次银行流水对账，告诉我匹配了几笔、还有哪几笔没对上，并导出三张表的底稿。
```

![dsh-bankrec क्विकस्टार्ट आउटपुट](docs/assets/quickstart.png)

अनइंस्टॉल करने के लिए `dsh plugin --profile <profile> remove dsh-bankrec` चलाएं।

## मुख्य क्षमताएं

- **बहु-फ़ॉर्मेट स्टेटमेंट आयात**: CSV, CAMT.053, CAMT.054 और MT940 को पूर्णांक सेंट व SHA-256 हैश के साथ आयात करता है।
- **1:1 सटीक मिलान और असंगत आइटम**: `bankrec_match` समान `amount_cents` और ±3 दिन की सीमा में 1:1 मिलान कर दोनों पक्षों के बेमेल आइटम लौटाता है।
- **CAMT बैलेंस, IBAN और CAMT.056 जांच**: `opening + entries = closing` की जांच, ISO 13616 (mod-97) IBAN सत्यापन और CAMT.056 रद्दीकरण अनुरोधों की केवल-पठन सूची।
- **3-शीट Excel वर्कपेपर**: `bankrec_export` `$DSH_HOME/storages/dsh-bankrec/exports/<account>-<period>.xlsx` (`Bank`, `GL`, `Matches`) लिखता है।

## कार्यप्रणाली

![dsh-bankrec कार्यप्रवाह आरेख](docs/assets/dsh-bankrec-flow-v5-light.svg)

बैंक (CSV / CAMT.053/054 / MT940) और लेजर (CSV) पंक्तियां स्थानीय `transactions` तालिका में संग्रहित होती हैं। मिलान चरण समान राशि और ≤3 दिन के अंतर वाले 1:1 जोड़ों को `matches` में दर्ज करता है, शेष पंक्तियों को असंगत के रूप में रखता है, और फिर CAMT शेष जांच व `.xlsx` निर्यात किया जा सकता है।

## कमांड, टूल और UI

| टूल | जोखिम | उद्देश्य |
| --- | --- | --- |
| `bankrec_ingest` | R1 स्थानीय लेखन | बैंक/लेजर CSV (`date,amount[,reference]`) आयात करता है |
| `bankrec_ingest_camt` | R1 स्थानीय लेखन | CAMT.053 XML स्टेटमेंट आयात करता है |
| `bankrec_ingest_camt054` | R1 स्थानीय लेखन | CAMT.054 डेबिट/क्रेडिट सूचनाएं आयात करता है |
| `bankrec_ingest_mt940` | R1 स्थानीय लेखन | SWIFT MT940 टेक्स्ट स्टेटमेंट आयात करता है |
| `bankrec_match` | R1 स्थानीय लेखन | समान राशि + ≤3 दिन पर 1:1 मिलान और असंगत पंक्तियां लौटाता है |
| `bankrec_reconcile_camt` | R0 केवल-पठन | CAMT प्रारंभिक + प्रविष्टियां = अंतिम शेष जांचता है |
| `bankrec_export` | R1 स्थानीय लेखन | 3-शीट `.xlsx` (`Bank` / `GL` / `Matches`) निर्यात करता है |
| `bankrec_iban_check` | R0 केवल-पठन | ISO 13616 (mod-97) के अनुसार IBAN सत्यापित करता है |
| `bankrec_camt056_list` | R0 केवल-पठन | CAMT.056 रद्दीकरण अनुरोध सूचीबद्ध करता है (कोई रद्दीकरण नहीं चलाता) |

## कॉन्फ़िगरेशन

किसी Schemastery कॉन्फ़िगरेशन कुंजी की आवश्यकता नहीं है। `DSH_BANKREC_HOME` और इनपुट विवरण के लिए [docs/configuration.md](docs/configuration.md) देखें।

```yaml
- insert:
    - id: dsh-bankrec
      name: dsh-bankrec
```

## सुरक्षा सीमाएं, अनुमतियां और ज्ञात सीमाएं

- **पूरी तरह ऑफ़लाइन**: कोई HTTP, DNS या WebSocket कॉल नहीं; बैंक, ERP या क्लाउड से नहीं जुड़ता और मूल फ़ाइलों को नहीं बदलता।
- **स्टोरेज सीमा**: सभी लेखन केवल `$DSH_HOME/storages/dsh-bankrec` (`DSH_BANKREC_HOME` द्वारा परिवर्तनीय) तक सीमित हैं।
- **कार्यक्षेत्र**: केवल स्थानीय मिलान वर्कपेपर तैयारी के लिए; स्वचालित समायोजन या ऑडिट निर्णय का विकल्प नहीं।

## संगतता

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0` (`0.4.1-alpha.1` PTC डिफ़ॉल्ट मोड के अनुकूल)
- **Node.js**: `^24.22.3 || >=26.13.1`
- **रनटाइम निर्भरताएं**: `fast-xml-parser`, `fflate`, `zod`

## विस्तार और उन्नत उपयोग

परीक्षण परिवेश में स्टोरेज अलग रखने के लिए `DSH_BANKREC_HOME` सेट करें और `node scripts/acceptance.mjs` चलाकर सभी 11 सार्वजनिक/सिंथेटिक स्वीकृति जांचें सत्यापित करें।

## FAQ

- **समान राशि वाली दो प्रविष्टियां क्यों नहीं मिलीं?**
  `bankrec_match` के लिए बिल्कुल समान `amount_cents` और ≤3 दिन का अंतर आवश्यक है; 1 सेंट का अंतर या >3 दिन का अंतर असंगत सूची में जाता है।
- **क्या `bankrec_camt056_list` लेन-देन रद्द करता है?**
  नहीं। यह R0 केवल-पठन टूल है जो केवल रद्दीकरण अनुरोध दिखाता है।
- **बहु-खाता CAMT फ़ाइल की जांच के लिए क्या आवश्यक है?**
  `bankrec_reconcile_camt` में स्पष्ट रूप से `account_id` पास करें।

## इकोसिस्टम और अंतर-संचालनीयता

PerryLink स्थानीय वित्त प्लगइन परिवार का हिस्सा, `dsh-ap-three-way`, `dsh-ar-aging`, `dsh-ar-collection` और `dsh-finclose-workbench` के साथ संगत। पूर्ण सूची [docs/family.md](docs/family.md) में देखें।

## विकास और लाइसेंस

- स्थानीय सत्यापन: `pnpm run check` (`lint`, `typecheck`, `test`, `check:readmes`, `gate:sku06`)
- लाइसेंस: Apache-2.0 ([LICENSE](LICENSE))
