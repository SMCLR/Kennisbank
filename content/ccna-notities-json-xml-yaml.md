---
id: ccna-notitie-json-xml-yaml
title: JSON, XML en YAML (data serialization)
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert wat data serialization is en hoe JSON, XML en YAML data als tekst weergeven, inclusief datatypes, syntaxis en de belangrijkste verschillen tussen de drie.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: beginner
tech: [JSON, XML, YAML, data serialization]
tags: [ccna, cursusnotities, json, xml, yaml, data serialization, netwerkautomatisering, rest api, ansible]
wp: [B1-K2-W2]
related: [ccna-notitie-rest-apis, ccna-notitie-introduction-to-network-automation, ccna-notitie-ansible-puppet-chef, ccna-notitie-software-defined-networking]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Applicaties moeten data met elkaar kunnen uitwisselen. Daarvoor gebruik je een afgesproken tekstformaat dat beide kanten begrijpen. Dit artikel behandelt de drie formaten die je bij netwerkautomatisering tegenkomt: JSON, XML en YAML.

## Data serialization

- **Data serialization** is het omzetten van data naar een gestandaardiseerd formaat of een vaste structuur. Die data kan worden opgeslagen (in een bestand) of verstuurd (over een netwerk) en later weer worden opgebouwd, bijvoorbeeld door een andere applicatie.
- Zo kan data worden uitgewisseld tussen applicaties op een manier die beide applicaties begrijpen.
- Data-serialization-talen laten je *variabelen* als tekst weergeven.

## JSON (JavaScript Object Notation)

JSON is een open standaard voor bestanden en data-uitwisseling. Het gebruikt leesbare tekst om data-objecten op te slaan en te versturen.

- Gestandaardiseerd in RFC 8259.
- Afgeleid van JavaScript, maar taalonafhankelijk. Veel moderne programmeertalen kunnen JSON genereren en lezen.
- REST APIs gebruiken vaak JSON.
- Whitespace (spaties, regeleinden) is niet significant.

JSON kent vier "primitieve" datatypes:

- String
- Number
- Boolean
- Null

JSON kent twee "gestructureerde" datatypes:

- Object
- Array

### Primitieve datatypes

| Type | Uitleg | Voorbeelden |
|------|--------|-------------|
| String | Tekstwaarde, tussen dubbele aanhalingstekens | `"Hello"`, `"Five"`, `"5"` |
| Number | Numerieke waarde, zonder aanhalingstekens | `5`, `100` |
| Boolean | Slechts twee mogelijke waarden, zonder aanhalingstekens | `true`, `false` |
| Null | De bewuste afwezigheid van een objectwaarde, zonder aanhalingstekens | `null` |

### Gestructureerde datatypes

Een **object** is een ongeordende lijst van *key-value pairs* (variabelen).

- Wordt soms een *dictionary* genoemd.
- Objecten staan tussen accolades `{}`.
- De *key* is een string.
- De *value* is elk geldig JSON-datatype (string, number, boolean, null, object, array).
- Key en value worden gescheiden door een dubbele punt `:`.
- Bij meerdere key-value pairs staat tussen elk paar een komma.

```json
{
  "hostname": "R1",
  "ip_address": "10.1.1.1",
  "interfaces": 4,
  "is_router": true,
  "location": null
}
```

Objecten kunnen ook in elkaar zitten (nesting):

```json
{
  "device": {
    "hostname": "R1",
    "mgmt": {
      "ip": "10.1.1.1",
      "mask": "255.255.255.0"
    }
  }
}
```

Een **array** is een reeks *values* gescheiden door komma's.

- Het zijn dus geen key-value pairs.
- De waarden hoeven niet van hetzelfde datatype te zijn.

```json
["R1", "R2", 5, true, null]
```

Een array kan ook objecten bevatten:

```json
{
  "devices": [
    {"hostname": "R1", "ip": "10.1.1.1"},
    {"hostname": "R2", "ip": "10.1.1.2"}
  ]
}
```

## XML (Extensible Markup Language)

XML is ontwikkeld als *markup language*, maar wordt nu ook gebruikt als algemene data-serialization-taal.

- Markup languages (zoals HTML) worden gebruikt om tekst op te maken (lettertype, grootte, kleur, kopjes enzovoort).
- XML is over het algemeen minder goed leesbaar dan JSON.
- Whitespace is niet significant.
- Wordt vaak gebruikt door REST APIs.
- De notatie lijkt op HTML: `<key> value </key>`.

```xml
<device>
  <hostname>R1</hostname>
  <ip_address>10.1.1.1</ip_address>
  <interfaces>
    <interface>G0/0</interface>
    <interface>G0/1</interface>
  </interfaces>
</device>
```

## YAML (YAML Ain't Markup Language)

YAML betekende oorspronkelijk *Yet Another Markup Language*. Om te benadrukken dat het een data-serialization-taal is en geen markup language, is de naam veranderd in *YAML Ain't Markup Language*.

- YAML wordt gebruikt door de automatiseringstool Ansible.
- Zeer goed leesbaar voor mensen.
- Whitespace **is wel significant** (anders dan bij JSON en XML). Inspringing (indentation) is erg belangrijk.
- YAML-bestanden beginnen met `---` (drie streepjes).
- Een `-` geeft een lijst aan.
- Keys en values worden geschreven als `key: value`.

```yaml
--- # begin van het YAML-document
hostname: R1
ip_address: 10.1.1.1
interfaces:
  - G0/0
  - G0/1
```

## Vergelijking van dezelfde data

Dezelfde data in JSON en in YAML:

```json
{
  "hostname": "R1",
  "interfaces": ["G0/0", "G0/1"]
}
```

```yaml
--- # begin van het YAML-document
hostname: R1
interfaces:
  - G0/0
  - G0/1
```

| Eigenschap | JSON | XML | YAML |
|------------|------|-----|------|
| Leesbaarheid | Goed | Minder goed | Zeer goed |
| Whitespace significant | Nee | Nee | Ja |
| Notatie | `{}`, `[]`, `key: value` | `<key>value</key>` | `key: value`, `-` voor lijsten |
| Typisch gebruik | REST APIs | REST APIs | Ansible |

> [!TIP] Let bij JSON op de aanhalingstekens. `"5"` is een string, `5` is een number.

## Onthoud

- Data serialization zet data om naar tekst zodat verschillende applicaties het kunnen uitwisselen.
- JSON heeft vier primitieve types (string, number, boolean, null) en twee gestructureerde types (object, array).
- Een JSON-object staat tussen `{}` met key-value pairs; een array staat tussen `[]` met losse waarden.
- XML gebruikt tags (`<key> value </key>`) en is minder leesbaar dan JSON.
- YAML is zeer leesbaar, begint met `---`, gebruikt `-` voor lijsten en heeft significante inspringing.
- REST APIs gebruiken vaak JSON of XML; Ansible gebruikt YAML.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 60: JSON, XML en YAML, uitleg](https://www.youtube.com/watch?v=nohde2-QNJ4)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
