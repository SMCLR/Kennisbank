---
id: database-schemawijzigingen-procedure
title: Database-schemawijzigingen plannen, uitvoeren en terugdraaien
category: applicaties-databases
subcategory: Databasebeheer
description: Een vendor-neutrale procedure om schemawijzigingen te beoordelen, te testen en gecontroleerd uit te rollen, met aandacht voor expand-contract en de grenzen van rollback.
kind: procedure
platform: Relationele databases
difficulty: gemiddeld
tech: [SQL, databases]
tags: [database, databaseschema, schemawijziging, migratie, deployment, rollback, expand-contract, DDL, onderhoudsvenster]
related: [sql-create-alter-drop, sql-transacties-indexen, sql-backup-restore, backup-herstelprocedure]
status: general
source: PostgreSQL Documentation - ALTER TABLE | https://www.postgresql.org/docs/current/sql-altertable.htm | official | 2026-12-01
---
## Doel

Een wijziging aan tabellen, kolommen, constraints of indexen kan applicaties breken, gegevens onbedoeld veranderen of lang locks veroorzaken. Deze procedure helpt je vooraf de impact te beoordelen, de wijziging in stappen uit te rollen en een herstelroute te kiezen die past bij wat er kan misgaan.

De aanpak is vendor-neutraal. Database-engines verschillen in DDL-syntaxis, transacties, locking en online schemawijzigingen. Controleer daarom de documentatie van de gebruikte engine en versie voordat je een wijziging uitvoert. De PostgreSQL-notities hieronder zijn specifiek voor de gedocumenteerde `ALTER TABLE`-bewerkingen.

## Wanneer gebruik je dit?

- Je voegt een kolom, constraint of index toe of wijzigt een bestaand schema.
- Een applicatierelease bevat een databasemigratie.
- Je wilt een wijziging met minimale onderbreking in productie uitvoeren.
- Je moet vooraf bepalen of terugdraaien echt mogelijk is.

## Classificeer de wijziging

Leg vast wat verandert en welke afhankelijkheden geraakt kunnen worden: applicatieversies, rapporten, integraties, geplande taken en beheerscripts. Beoordeel daarna de wijziging:

| Type | Voorbeelden | Aandachtspunt |
|---|---|---|
| **Uitbreidend en compatibel** | Een optionele kolom toevoegen; een nieuwe tabel toevoegen | Oude en nieuwe applicatieversies moeten tijdens de uitrol naast elkaar kunnen werken. |
| **Wijzigend** | Een kolomtype of constraint aanpassen; gegevens omzetten | Bestaande waarden kunnen ongeldig zijn of conversie kan lang duren. |
| **Verwijderend of destructief** | Een kolom, tabel of constraint verwijderen; gegevens afkappen | Herstel vereist mogelijk een back-up of een aparte datamigratie; een schemawijziging terugdraaien brengt verwijderde gegevens niet vanzelf terug. |

Behandel een verandering als potentieel risicovol wanneer ze bestaande gegevens herschrijft, een grote tabel controleert, een constraint afdwingt of een object verwijdert. Beoordeel de verwachte duur, benodigde schijfruimte, blokkering van gelijktijdige queries en impact op applicaties.

> [!INFO] PostgreSQL documenteert per `ALTER TABLE`-subopdracht de vereiste lock en mogelijke scans of herschrijvingen. Veel vormen nemen een sterke lock; de precieze impact hangt af van de gekozen bewerking en PostgreSQL-versie. Controleer de paragraaf *Notes* en de beschrijving van de specifieke subopdracht voordat je een productiewijziging plant.

## Plan de wijziging

1. **Beschrijf het gewenste eindresultaat.** Noteer welke objecten en gegevens veranderen en hoe je na afloop vaststelt dat het resultaat klopt.
2. **Controleer afhankelijkheden en compatibiliteit.** Zoek uit welke applicatieversies, queries en integraties de betrokken objecten gebruiken. Plan de volgorde van database- en applicatiewijzigingen.
3. **Kies een uitrolstrategie.** Voor een kleine, compatibele wijziging kan één gecontroleerde stap volstaan. Kies voor een risicovolle of verwijderende wijziging een gefaseerde aanpak.
4. **Test met representatieve gegevens.** Meet uitvoeringstijd en controleer zowel normale als uitzonderlijke gegevens. Test ook wat applicatieversies vóór, tijdens en na de wijziging zien.
5. **Regel herstel en besluitvorming.** Leg het onderhoudsvenster, de verantwoordelijke, communicatie, stopcriteria en herstelroute vast. Controleer dat de back-up bruikbaar is en dat herstel uitvoerbaar is binnen de afgesproken hersteltijd.
6. **Beoordeel het plan vlak voor uitvoering.** Controleer dat de juiste omgeving en database zijn geselecteerd, er geen concurrerende wijziging loopt en de benodigde ruimte en monitoring beschikbaar zijn.

## Gefaseerde uitrol met expand-contract

Gebruik *expand-contract* wanneer een wijziging niet veilig in één stap kan worden uitgerold of wanneer oude en nieuwe applicatieversies tijdelijk tegelijk actief zijn.

### Expand: voeg compatibiliteit toe

Voeg eerst de nieuwe structuur toe zonder de bestaande structuur meteen te verwijderen. Houd de toevoeging zo compatibel mogelijk met de huidige applicatie. Wanneer bestaande rijen nieuwe waarden nodig hebben, plan dan hoe die waarden gecontroleerd en in beheersbare batches worden gevuld.

### Migrate: verplaats gebruik en gegevens

Rol applicatiecode uit die de oude en nieuwe situatie aankan. Migreer gegevens gecontroleerd en herhaalbaar; registreer voortgang en valideer aantallen, volledigheid en relevante bedrijfsregels. Schakel daarna het gebruik stapsgewijs over en controleer foutmeldingen, prestaties en datakwaliteit.

### Contract: verwijder oude structuur later

Verwijder de oude kolom, tabel of constraint pas nadat is vastgesteld dat geen actieve applicatieversie, rapportage of integratie die nog gebruikt. Plan het verwijderen als een afzonderlijke wijziging met eigen impactbeoordeling en herstelplan.

> [!TIP] Houd de migratiestappen en de applicatierelease bij elkaar in versiebeheer. Een nieuwe databasekolom toevoegen en pas later verwijderen maakt de overgang beter controleerbaar dan een directe hernoeming of verwijdering.

## Uitvoeren en controleren

1. Start volgens het goedgekeurde wijzigingsplan en noteer de starttijd en gebruikte migratieversie.
2. Houd database- en applicatiemonitoring in de gaten. Stop of pauzeer bij onverwachte blokkering, foutpieken, groeiend replica-achterstand of overschrijding van de afgesproken tijdsgrens.
3. Controleer na uitvoering het schema en de relevante gegevens met de procedures die bij de gebruikte database horen.
4. Voer functionele controles uit op de applicatie en afhankelijke rapporten of integraties.
5. Leg de eindstatus, afwijkingen, duur en eventuele vervolgacties vast in de wijzigingsregistratie.

## Terugdraaien en rollback-limieten

Kies per wijziging vooraf welke van deze herstelroutes geldt:

- **Applicatierollback:** zet de applicatie terug naar de vorige versie als die versie nog compatibel is met het uitgebreide schema.
- **Schemarollback:** voer een omgekeerde schemaverandering uit wanneer dat veilig kan en geen noodzakelijke gegevens verloren gaan.
- **Roll-forward:** herstel de dienst met een nieuwe, corrigerende wijziging als de oorspronkelijke wijziging of gegevensconversie niet veilig omkeerbaar is.
- **Back-upherstel:** herstel naar een geschikte herstelomgeving of herstelpunt wanneer gegevens verloren of beschadigd zijn. Beoordeel vooraf welk werk sinds dat herstelpunt behouden moet blijven.

Een teruggedraaide DDL-bewerking maakt niet automatisch een eerder uitgevoerde gegevensconversie ongedaan. Een verwijderde kolom bevat na herstel van alleen het schema nog steeds niet de oude waarden. Ook een applicatierollback helpt niet als de nieuwe code al gegevens heeft opgeslagen in een vorm die de oude code niet begrijpt.

Database-engines verschillen in de DDL-bewerkingen die binnen een transactie kunnen worden teruggedraaid. Zelfs als een schemawijziging transactioneel terug kan, blijven externe effecten buiten die transactie vallen, zoals reeds verzonden berichten of wijzigingen in andere systemen. Verifieer dus de transactieregels van precies de gekozen bewerking en engine; behandel `ROLLBACK` niet als universeel herstelplan.

## Veelvoorkomende fouten

- **Een kolom verwijderen in dezelfde release waarin de applicatie stopt met gebruiken.** Een nog actieve oude versie of rapportage kan die kolom nodig hebben. Verwijder haar pas in de contractfase.
- **Aannemen dat een back-up voldoende is.** Controleer herstelbaarheid en bepaal hoe wijzigingen na het herstelpunt worden behandeld.
- **Grote wijziging zonder duurtest uitvoeren.** Een tabelscan, conversie of lock kan langer duren dan het onderhoudsvenster.
- **Alleen het schema valideren.** Controleer ook gegevens, applicatiegedrag en afhankelijke systemen.
- **Een mislukte rollback blijven herhalen.** Stop, bewaar logs en de actuele toestand, en kies met de verantwoordelijke een gecontroleerde roll-forward- of herstelroute.

## Controle achteraf

- Het schema komt overeen met de beoogde versie en validatiecontroles slagen.
- De applicatie en bekende afhankelijkheden werken met de nieuwe structuur.
- Monitoring toont geen onverwachte fouten of langdurige belasting door de wijziging.
- De wijzigingsregistratie vermeldt de uitgevoerde stappen, uitkomst en eventuele resterende contractstap.
- De herstelroute en migratiebestanden zijn bijgewerkt voor de uiteindelijke toestand.
