---
id: cisco-aireos-naar-9800-migratie
title: Van een AireOS-controller naar de Catalyst 9800 migreren
category: cisco
subcategory: wireless
description: Zet WLAN's en access points gefaseerd over van een AireOS-controller naar een Catalyst 9800 en houd rekening met het andere configuratiemodel.
kind: procedure
platform: Cisco AireOS en Cisco IOS XE (Catalyst 9800)
difficulty: gevorderd
tech: [Catalyst 9800, AireOS, WLC, CAPWAP]
tags: [migratie, wlc, 9800, aireos, tags en profielen]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Cisco Catalyst 9800 | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een AireOS-configuratie kun je niet rechtstreeks op een Catalyst 9800 plakken, omdat de 9800 op IOS XE draait en met profielen en tags werkt.

## Verschillen in configuratiemodel

| AireOS | Catalyst 9800 |
| --- | --- |
| WLAN | WLAN-profiel plus policy-profiel |
| Interface of interfacegroep | VLAN in het policy-profiel |
| AP-groep | Policy tag, site tag en RF tag |
| FlexConnect-groep | Flex-profiel, gekoppeld aan een site tag |

## Stappenplan

1. Controleer in de compatibiliteitsmatrix of elk AP-model door de gekozen IOS XE-versie wordt ondersteund.
2. Leg de oude situatie vast met `show ap summary`, `show wlan summary` en `show interface summary`.
3. Zet de configuratie om met de conversietool van Cisco en loop het resultaat regel voor regel na. Sleutels en RADIUS-geheimen controleer je apart.
4. Richt op de 9800 het landnummer, de VLAN's, de trunk, RADIUS en de profielen en tags in.
5. Voeg de nieuwe controller als client toe op de RADIUS-server.
6. Verplaats eerst een klein aantal pilot-AP's en test daarna met echte clients.
7. Zet de rest per gebouw of verdieping over, buiten werktijd.

Een AP stuur je vanaf AireOS naar de nieuwe controller met:

```cisco change
config ap primary-base <naam-9800> <ap-naam> <ip-adres-9800>
```

Het AP herstart de verbinding en downloadt zo nodig nieuwe software. Clients op dat AP vallen intussen weg. Houd de AireOS-controller beschikbaar als terugvaloptie.

Op de 9800 koppel je tags aan een AP op basis van het Ethernet-MAC-adres:

```cisco change
configure terminal
ap <ethernet-mac>
 policy-tag PT-KANTOOR
 site-tag ST-HOOFDLOCATIE
 rf-tag RF-KANTOOR
end
```

Moeten clients tijdens de overgang tussen beide controllers roamen, controleer dan vooraf of jouw versies mobility met elkaar ondersteunen.

## Controle achteraf

```cisco safe
show ap summary
show ap tag summary
show wlan summary
show wireless client summary
```

Vergelijk het aantal AP's met de uitgangssituatie. Test per SSID het aanmelden, het verkregen VLAN en roamen tussen twee AP's.

---
id: cisco-access-point-families
title: Cisco access point-families: Catalyst 9100, CW9100 en Meraki MR vergeleken
category: cisco
subcategory: wireless
description: Herken de drie AP-families van Cisco aan hun typenummer, wifi-generatie en beheerplatform.
kind: reference
platform: Cisco Catalyst, Cisco Wireless en Meraki
difficulty: beginner
tech: [Catalyst 9100, CW9100, Meraki MR, Wi-Fi 6, Wi-Fi 7]
tags: [access point, wifi 6, wifi 7, modellen, beheer]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Cisco wireless | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij vervanging of uitbreiding moet je weten welke AP's bij je beheerplatform passen. Dit overzicht helpt om een typenummer snel te plaatsen.

## Families

| Familie | Voorbeelden | Wifi-generatie | Beheer |
| --- | --- | --- | --- |
| Catalyst 9100 | 9105, 9115, 9120, 9130 | Wi-Fi 6 | Catalyst 9800 |
| Catalyst 9100 | 9124 (buiten) | Wi-Fi 6 | Catalyst 9800 |
| Catalyst 9100 | 9136 | Wi-Fi 6E | Catalyst 9800 of Meraki-dashboard |
| CW916x | CW9162, CW9164, CW9166 | Wi-Fi 6E | Catalyst 9800 of Meraki-dashboard |
| CW917x | CW9172, CW9176, CW9178 | Wi-Fi 7 | Catalyst 9800 of Meraki-dashboard |
| Meraki MR | MR36, MR46, MR57 | Wi-Fi 6 en 6E | Meraki-dashboard |

Welke functies en welke softwareversie nodig zijn, verschilt per model. Controleer dat altijd in de datasheet en de compatibiliteitsmatrix.

## Waar let je op bij de keuze

1. **Beheer**: heb je al een 9800 of werk je volledig in de cloud?
2. **Voeding**: nieuwere modellen vragen vaak meer dan PoE+ om alle radio's op volle capaciteit te gebruiken. Reken het budget van de switch na.
3. **Uplink**: bij Wi-Fi 6E en 7 kan 1 Gbit/s een bottleneck worden. Kijk naar multigigabit-poorten.
4. **6 GHz**: alleen Wi-Fi 6E- en 7-clients gebruiken die band, en WPA3 of Enhanced Open is verplicht.
5. **Licentie**: cloudbeheerde AP's werken niet zonder geldige licentie.

## Een bestaand AP herkennen

Op de Catalyst 9800 zie je model en softwareversie van de aangesloten AP's:

```cisco safe
show ap summary
show ap name <ap-naam> config general
```

In het Meraki-dashboard staan model en firmware in de lijst met access points. Op de behuizing staat het typenummer op het label.

## Controle achteraf

Maak een lijst met per AP het model, de locatie, het beheerplatform en de aangesloten switchpoort. Controleer dat elk model wordt ondersteund door de software van je controller en dat de switch het gevraagde PoE-vermogen levert.

---
id: cisco-spaces-locatiediensten
title: Cisco Spaces: locatiediensten en bezettingsdata uit het wifi-netwerk
category: cisco
subcategory: wireless
description: Begrijp hoe Cisco Spaces gegevens van access points omzet in bezetting, locatie en analyses, en waar de grenzen liggen.
kind: concept
platform: Cisco Spaces met Catalyst 9800 of Meraki
difficulty: gemiddeld
tech: [Cisco Spaces, Catalyst 9800, NMSP, Meraki]
tags: [locatie, bezetting, analytics, privacy, wifi]
wp: [B1-K1-W1, P2-K1-W1]
status: general
source: Cisco Spaces | https://spaces.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Access points horen welke apparaten in de buurt zijn en hoe sterk hun signaal is. Cisco Spaces (eerder DNA Spaces) is een clouddienst die deze gegevens verwerkt tot overzichten, bijvoorbeeld hoe druk een verdieping is of hoe lang bezoekers blijven.

## Gegevensstroom

| Koppeling | Wanneer |
| --- | --- |
| Spaces Connector (virtuele machine op locatie) | Tussenstation tussen controller en cloud |
| Directe verbinding vanaf de controller | Kleinere opzet zonder extra VM |
| Meraki-koppeling | Netwerken die in het Meraki-dashboard beheerd worden |

De Catalyst 9800 levert de gegevens via NMSP (Network Mobility Services Protocol). Controleer de koppeling op de controller:

```cisco safe
show nmsp status
show nmsp subscription summary
```

## Nauwkeurigheid

- **Aanwezigheid**: een apparaat is in de buurt van een AP of locatie. Hiervoor volstaan weinig AP's.
- **Positie op een plattegrond**: vraagt kaarten met juist geplaatste AP's, die het apparaat met meerdere tegelijk horen.
- **MAC-randomisatie**: telefoons gebruiken wisselende MAC-adressen. Unieke bezoekers tellen op basis van niet-verbonden apparaten is daardoor onbetrouwbaar.

Gebruik de cijfers als trend, niet als exacte telling. Een persoon kan nul, een of meerdere apparaten bij zich hebben.

## Privacy

Locatiegegevens van personen vallen onder de AVG. Bepaal vooraf het doel, informeer medewerkers en bezoekers, beperk de bewaartermijn en gebruik geanonimiseerde of geaggregeerde rapporten als dat genoeg is. Betrek de privacyfunctionaris en waar nodig de ondernemingsraad voordat je begint.

Welke functies je krijgt, hangt af van de licentie.

## Controle achteraf

Controleer dat de koppeling actief is en dat de locatiehiërarchie klopt met het gebouw. Vergelijk op een rustig en een druk moment de getoonde bezetting met een handmatige telling, zodat je weet hoe groot de afwijking is.

---
id: meraki-ms-switches-dashboard
title: Meraki MS-switches: poorten, VLAN's en ACL's beheren via het dashboard
category: cisco
subcategory: meraki
description: Stel switchpoorten en ACL's in via het Meraki-dashboard en gebruik de ingebouwde hulpmiddelen om storingen te vinden.
kind: procedure
platform: Meraki MS
difficulty: beginner
tech: [Meraki, MS-switch, VLAN, ACL]
tags: [meraki, switchpoort, vlan, acl, poorttags]
wp: [B1-K1-W2, B1-K2-W2]
status: general
source: Meraki documentatie | https://documentation.meraki.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een MS-switch beheer je in het dashboard. Wijzigingen worden vanuit de cloud naar de switch gestuurd, wat meestal binnen enkele minuten gebeurt.

## Poorten instellen

1. Ga naar **Switching > Monitor > Switch ports**.
2. Vink een of meer poorten aan en kies **Edit**.
3. Kies het type en vul de VLAN's in.

| Instelling | Access-poort | Trunk-poort |
| --- | --- | --- |
| VLAN | Het VLAN van de werkplek | Native VLAN |
| Extra | Voice VLAN voor de telefoon | Allowed VLANs |
| Typisch gebruik | Pc, printer, telefoon | AP, switch, firewall |

Poorten staan standaard als trunk met native VLAN 1. Zet werkplekpoorten daarom bewust op access en schakel ongebruikte poorten uit.

Geef poorten **tags** (bijvoorbeeld `printer` of `uplink`) en filter er later op, zodat je een groep in een keer wijzigt.

Let op: pas de uplink niet aan zonder na te denken. Verlies je het VLAN waarmee de switch de cloud bereikt, dan komt een correctie niet meer aan.

## ACL's

Onder **Switching > Configure > ACL** maak je IPv4-regels met protocol, bron, doel, poorten en VLAN. De regels:

- gelden voor alle switches in het netwerk;
- worden van boven naar beneden verwerkt;
- zijn stateless, dus houd rekening met retourverkeer;
- eindigen met een standaardregel die alles toestaat.

Voorbeeld om het gastnetwerk van servers te weren: deny, any, bron `192.168.50.0/24`, doel `192.168.10.0/24`.

## Problemen opsporen

- Open de poort: je ziet status, snelheid, PoE-verbruik, CDP/LLDP-buur en fouten.
- Op de pagina van de switch voer je onder de tools een ping, kabeltest of poortcyclus uit.
- Via **Network-wide > Monitor > Event log** zie je linkwisselingen en STP-gebeurtenissen.
- Met **Network-wide > Monitor > Packet capture** vang je verkeer op een poort.

Een kabeltest en een poortcyclus onderbreken de verbinding kort.

## Controle achteraf

Controleer dat de switch weer als online zichtbaar is en de configuratie als actueel wordt gemeld. Test vanaf een aangesloten client het IP-adres, de gateway en dat het geblokkeerde verkeer echt niet doorkomt.

---
id: meraki-mx-firewall-content-filtering
title: Meraki MX-beveiliging: firewallregels, content filtering en threat protection
category: cisco
subcategory: meraki
description: Stel op een Meraki MX uitgaande firewallregels, webfiltering, malwarescan en IDS/IPS in en test of ze werken.
kind: procedure
platform: Meraki MX
difficulty: gemiddeld
tech: [Meraki, MX, Firewall, IPS, Content filtering]
tags: [meraki, firewall, content filtering, ids, ips]
wp: [B1-K1-W2, P2-K2-W1]
status: general
source: Meraki documentatie | https://documentation.meraki.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De MX is firewall en internetgateway. Je beperkt verkeer op laag 3 en 4, blokkeert toepassingen op laag 7, filtert websites en laat bekende aanvallen en malware tegenhouden.

## Layer 3-regels

Ga naar **Security & SD-WAN > Configure > Firewall**. Uitgaande regels worden van boven naar beneden verwerkt en standaard is alles toegestaan. Ze gelden ook voor verkeer tussen eigen VLAN's. Verkeer door site-to-site VPN heeft eigen regels.

Voorbeeld voor gast-VLAN `192.168.50.0/24` met een interne DNS-server:

| Volgorde | Actie | Protocol | Bron | Doel | Poort |
| --- | --- | --- | --- | --- | --- |
| 1 | Allow | UDP | 192.168.50.0/24 | 192.168.10.10/32 | 53 |
| 2 | Allow | TCP | 192.168.50.0/24 | 192.168.10.10/32 | 53 |
| 3 | Deny | Any | 192.168.50.0/24 | 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16 | Any |

Zonder regel 3 kan een gast bij interne systemen, ook al is er een apart VLAN.

## Layer 7-regels

Op dezelfde pagina blokkeer je toepassingen of categorieën, zoals peer-to-peer. Deze regels kunnen alleen blokkeren.

## Content filtering

Onder **Security & SD-WAN > Configure > Content filtering** blokkeer je categorieën en losse URL's. Een URL op de toegestane lijst gaat voor op een blokkade, dus houd die lijst kort. Voor een strenger beleid per groep gebruik je group policies.

## Threat protection

Onder **Security & SD-WAN > Configure > Threat protection** staan:

- **AMP**: controleert gedownloade bestanden op malware.
- **Intrusion detection and prevention**: kies detectie (alleen melden) of preventie (blokkeren), en een regelset zoals Connectivity, Balanced of Security.

Deze functies vragen een licentie met geavanceerde beveiliging. Begin in detectiemodus, bekijk de meldingen en schakel daarna naar preventie.

## Controle achteraf

Test vanaf een client in het gastnetwerk: internet werkt, een interne server is niet bereikbaar en een website uit een geblokkeerde categorie wordt geweigerd.

```powershell safe
Resolve-DnsName www.cisco.com
Test-NetConnection 192.168.10.20 -Port 445
```

De tweede test moet mislukken, mits dezelfde test vanuit een toegestaan VLAN wel slaagt. Bekijk daarna het Security center op geregistreerde gebeurtenissen.

---
id: meraki-firmwarebeheer-upgrades
title: Firmwarebeheer in Meraki: geplande upgrades en release-kanalen
category: cisco
subcategory: meraki
description: Plan firmware-upgrades van Meraki-apparaten, kies een releasekanaal en weet wanneer je nog kunt terugdraaien.
kind: procedure
platform: Meraki-dashboard
difficulty: gemiddeld
tech: [Meraki, Firmware, MX, MS, MR]
tags: [meraki, firmware, upgrade, rollback, onderhoudsvenster]
wp: [B1-K1-W2, B1-K3-W2]
status: general
source: Meraki documentatie | https://documentation.meraki.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Meraki levert firmware vanuit de cloud en kan upgrades zelf inplannen. Jij bepaalt het moment en de volgorde, zodat een herstart niet midden op de werkdag valt.

## Release-kanalen

| Kanaal | Gebruik |
| --- | --- |
| Stable | Productie |
| Stable release candidate | Nieuwe versie die al breder wordt gebruikt en kandidaat is voor stable |
| Beta | Testnetwerken en nieuwe functies |

## Upgrade plannen

1. Open **Organization > Configure > Firmware upgrades**. Je ziet per netwerk en producttype de huidige versie en geplande upgrades.
2. Lees de release notes, inclusief de bekende problemen.
3. Selecteer eerst een test- of pilotnetwerk en plan de upgrade.
4. Plan na een paar dagen zonder problemen de overige netwerken, in groepen.
5. Stel per netwerk een voorkeursvenster in onder **Network-wide > Configure > General**.

Controleer ook de tijdzone van het netwerk, anders valt het venster op een verkeerd moment. Houd rekening met uitval: een MX zonder warm spare, een switch of een AP is tijdens de herstart niet beschikbaar. Bij switches kun je met staged upgrades bepalen welke eerst aan de beurt zijn, bijvoorbeeld toegangsswitches vóór de core.

## Uitstellen en terugdraaien

Een geplande upgrade kun je naar een ander moment verzetten. Oneindig uitstellen kan niet: bij beveiligingsproblemen of einde ondersteuning kan Meraki een upgrade inplannen. Houd de e-mailmeldingen daarover in de gaten.

Terugdraaien kan via dezelfde pagina, maar alleen gedurende een beperkte periode na de upgrade (doorgaans 14 dagen) en niet naar elke versie. Ook een rollback herstart de apparaten.

## Controle achteraf

- Alle apparaten zijn weer online en tonen de nieuwe versie.
- Het event log bevat geen herhaalde herstarts of poortfouten.
- Internet, VPN-tunnels, wifi-aanmelding en telefonie zijn getest.
- De wijziging is vastgelegd met datum, oude en nieuwe versie.

---
id: meraki-systems-manager-mdm
title: Meraki Systems Manager: apparaatbeheer (MDM) voor laptops en mobiele apparaten
category: cisco
subcategory: meraki
description: Schrijf apparaten in bij Meraki Systems Manager, rol profielen uit met tags en bekijk de inventaris.
kind: procedure
platform: Meraki Systems Manager (iOS, Android, macOS, Windows)
difficulty: gemiddeld
tech: [Meraki, Systems Manager, MDM]
tags: [mdm, inschrijven, profielen, inventaris, meraki]
wp: [B1-K1-W2, B1-K2-W2]
status: general
source: Meraki documentatie | https://documentation.meraki.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Systems Manager beheer je apparaten vanuit hetzelfde dashboard als het netwerk: instellingen en apps uitrollen, inventaris bekijken en een kwijtgeraakt toestel vergrendelen of wissen.

## Voorbereiding

- Voor Apple-apparaten is een Apple Push-certificaat (APNs) nodig. Vernieuw het jaarlijks met hetzelfde Apple-account, anders moet je apparaten opnieuw inschrijven.
- Voor zakelijk beheer van Android koppel je Android Enterprise.
- Voor automatische inschrijving van nieuwe Apple-apparaten gebruik je Apple Business Manager.
- Controleer licenties en de actuele productstatus bij Cisco voordat je een nieuwe uitrol start.

## Inschrijven

1. Maak een netwerk van het type Systems Manager.
2. Kies in het Systems Manager-menu de optie om apparaten toe te voegen.
3. Volg de instructie per platform: een inschrijflink of QR-code voor mobiel, of de agent voor Windows en macOS.
4. Controleer dat het apparaat in de apparatenlijst verschijnt.

## Profielen en tags

Een profiel bundelt instellingen zoals wifi, wachtwoordbeleid, VPN of beperkingen. Met **tags** bepaal je welke apparaten het krijgen.

| Tag | Profiel | Apps |
| --- | --- | --- |
| kantoor-laptop | Wifi, certificaat | Office, VPN-client |
| magazijn-tablet | Beperkte modus | Scan-app |
| test | Nieuwe instellingen | Pilotapps |

Rol een nieuw profiel eerst uit naar de tag `test`. Een fout in een wifiprofiel kan een apparaat van het netwerk halen.

## Beheeracties

> [!GEVAAR]
> **Wissen is onomkeerbaar.** Een volledige wisactie verwijdert alle gegevens op het apparaat. Controleer naam, serienummer en eigenaar. Gebruik bij privétoestellen alleen het verwijderen van zakelijke gegevens.

Vergrendelen en inventaris opvragen zijn minder ingrijpend en meestal de eerste stap bij verlies.

## Controle achteraf

Controleer in de apparaatdetails dat het toestel recent contact had, de juiste tags heeft en dat de profielen en apps als geïnstalleerd staan. Test op het apparaat zelf of de wifi verbinding maakt en het wachtwoordbeleid wordt afgedwongen.

---
id: meraki-mv-camera-mt-sensoren
title: Meraki MV-camera's en MT-sensoren: beheer en toepassingen
category: cisco
subcategory: meraki
description: Richt cloudbeheerde Meraki-camera's en omgevingssensoren in en stel zinvolle meldingen in.
kind: procedure
platform: Meraki MV en MT
difficulty: beginner
tech: [Meraki, MV, MT, IoT, PoE]
tags: [camera, sensor, serverruimte, meldingen, privacy]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Meraki documentatie | https://documentation.meraki.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

MV-camera's en MT-sensoren beheer je in hetzelfde dashboard als de rest van het netwerk. Een bekende toepassing is bewaking van een serverruimte.

## Sensoren kiezen

| Model | Meet of doet |
| --- | --- |
| MT10 | Temperatuur en luchtvochtigheid |
| MT12 | Waterlekkage |
| MT14 / MT15 | Luchtkwaliteit |
| MT20 | Deur open of dicht |
| MT30 | Drukknop voor een eigen actie |

MT-sensoren verbinden via Bluetooth Low Energy met een gateway, zoals een geschikte Meraki AP of camera in de buurt. Zonder gateway binnen bereik komen er geen metingen binnen.

## Inrichten

1. Claim de serienummers in de organisatie en voeg ze toe aan een netwerk.
2. Sluit een camera aan op een PoE-switchpoort in een apart VLAN met internettoegang.
3. Geef elk apparaat een duidelijke naam met locatie, bijvoorbeeld `SER-01-deur`.
4. Stel bij de camera beeldhoek, resolutie, bewaartermijn en opnameschema in.
5. Stel meldingen in, met ontvangers en drempelwaarden.

Zinvolle meldingen zijn: temperatuur boven de grens gedurende enkele minuten, water gedetecteerd, deur open buiten kantoortijd, camera of sensor offline en lage batterij. Gebruik een vertraging, zodat een korte piek geen melding geeft.

## Privacy bij camera's

Camerabeelden zijn persoonsgegevens. Bepaal het doel, hang bordjes op, richt de camera niet op meer dan nodig en beperk wie beelden mag terugkijken. De Autoriteit Persoonsgegevens noemt als richtlijn maximaal vier weken bewaren, tenzij een incident langer bewaren nodig maakt. Betrek bij cameratoezicht op personeel de ondernemingsraad.

## Controle achteraf

- Alle apparaten staan online en de camera levert live en teruggespeeld beeld.
- Test elke melding echt: open de deur, of houd een vochtige doek bij de waterdetector, en controleer dat de e-mail of pushmelding aankomt.
- Controleer dat alleen bevoegde accounts bij de beelden kunnen.

---
id: meraki-dashboard-api-eerste-stappen
title: Meraki Dashboard API: API-sleutel, organisaties en eerste aanroepen
category: cisco
subcategory: meraki
description: Schakel de Meraki Dashboard API in, bewaar de sleutel veilig en vraag organisaties, netwerken en apparaten op.
kind: procedure
platform: Meraki Dashboard API v1
difficulty: gemiddeld
tech: [Meraki, REST API, curl, PowerShell, Python]
tags: [api, api-sleutel, json, automatisering, meraki]
wp: [B1-K3-W1, P2-K2-W2]
status: general
source: Meraki Developer | https://developer.cisco.com/meraki/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met de Dashboard API vraag je gegevens uit het dashboard op zonder te klikken, bijvoorbeeld voor een inventarislijst.

## Inschakelen en sleutel maken

1. Zet API-toegang aan voor de organisatie (**Organization > Configure > Settings**, of de pagina API & Webhooks in nieuwere dashboards).
2. Maak in je profiel een API-sleutel aan. Je ziet hem maar een keer.
3. Bewaar hem in een wachtwoordkluis, nooit in een script of Git-repository.

De sleutel heeft dezelfde rechten als jouw account. Gebruik voor uitlezen bij voorkeur een account met alleen leesrechten.

## Eerste aanroepen

De basis-URL is `https://api.meraki.com/api/v1`. Vraag eerst de organisaties op, daarna met het organisatie-ID de netwerken en apparaten.

```bash safe
read -rs MERAKI_DASHBOARD_API_KEY
curl -sL -H "Authorization: Bearer $MERAKI_DASHBOARD_API_KEY" \
  https://api.meraki.com/api/v1/organizations
curl -sL -H "Authorization: Bearer $MERAKI_DASHBOARD_API_KEY" \
  https://api.meraki.com/api/v1/organizations/<organizationId>/networks
curl -sL -H "Authorization: Bearer $MERAKI_DASHBOARD_API_KEY" \
  https://api.meraki.com/api/v1/organizations/<organizationId>/devices
```

In PowerShell:

```powershell safe
$h = @{ Authorization = "Bearer $env:MERAKI_DASHBOARD_API_KEY" }
Invoke-RestMethod -Uri 'https://api.meraki.com/api/v1/organizations' -Headers $h
```

Met de officiële Python-bibliotheek (`pip install meraki`), die de sleutel uit dezelfde omgevingsvariabele leest:

```python safe
import meraki

dashboard = meraki.DashboardAPI(output_log=False)
for org in dashboard.organizations.getOrganizations():
    print(org["id"], org["name"])
```

Voor Python moet de variabele geëxporteerd zijn (`export MERAKI_DASHBOARD_API_KEY`).

## Limieten en foutcodes

| Code | Betekenis |
| --- | --- |
| 401 | Sleutel ontbreekt of is ongeldig |
| 404 | Verkeerd ID, geen rechten of API niet ingeschakeld |
| 429 | Te veel verzoeken; wacht volgens de header Retry-After |

Per organisatie geldt een limiet van enkele verzoeken per seconde (in de regel 10). Grote lijsten komen in pagina's; volg de `Link`-header.

## Controle achteraf

Vergelijk het aantal apparaten uit de API met het dashboard. Trek een testsleutel die je niet meer nodig hebt in.

---
id: cisco-business-dashboard
title: Cisco Business Dashboard: meerdere CBS-apparaten centraal beheren
category: cisco
subcategory: small-business
description: Beheer inventaris, firmware en configuratieback-ups van kleine Cisco-netwerken vanuit Cisco Business Dashboard.
kind: concept
platform: Cisco Business Dashboard met Cisco Business-apparaten
difficulty: beginner
tech: [Cisco Business Dashboard, CBS, Small Business]
tags: [cbs, centraal beheer, inventaris, firmware, back-up]
wp: [B1-K1-W2, B1-K3-W2]
status: general
source: Cisco Business Dashboard | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wie meerdere kleine netwerken beheert, wil niet bij elke switch apart inloggen. Cisco Business Dashboard verzamelt Cisco Business-switches, -routers en -access points in een webinterface.

> [!VERIFIEER]
> Controleer bij Cisco de actuele productstatus, einde-verkoopdata, licentievoorwaarden en ondersteunde modellen voordat je een nieuwe omgeving opzet.

## Opbouw

| Onderdeel | Rol |
| --- | --- |
| Dashboard | Centrale server, bijvoorbeeld als virtuele machine of in de cloud |
| Probe | Ontdekt op locatie de apparaten en geeft ze door aan het dashboard |
| Ingebouwde agent | Sommige apparaten verbinden rechtstreeks, zonder aparte probe |

De apparaten worden ingedeeld in organisaties en netwerken, zodat je klanten of vestigingen gescheiden houdt.

## Wat je ermee doet

- **Inventaris**: model, serienummer, firmwareversie en status per apparaat.
- **Topologie**: zien hoe apparaten onderling verbonden zijn.
- **Firmware**: zien welke apparaten achterlopen en upgrades gepland uitvoeren.
- **Configuratie**: back-ups maken, terugzetten en instellingen zoals VLAN's of wifi op meerdere apparaten toepassen.
- **Bewaking en rapporten**: meldingen bij uitval en overzichten van levenscyclus en ondersteuning.

## Veilig gebruik

1. Zet het dashboard niet onbeperkt open op internet; beperk de toegang en gebruik HTTPS.
2. Geef elke beheerder een eigen account met passende rechten.
3. Maak een configuratieback-up voordat je firmware of instellingen wijzigt.
4. Upgrade eerst een apparaat en pas daarna de rest.
5. Maak ook een back-up van het dashboard zelf.

Een terugzetactie overschrijft de configuratie van het apparaat. Controleer vooraf of de back-up bij hetzelfde model hoort, anders kun je de beheertoegang verliezen.

## Verschil met Meraki

Business Dashboard host je meestal zelf en beheert Cisco Business-apparaten. Meraki is een clouddienst met eigen hardware en licenties. De twee zijn niet uitwisselbaar.

## Controle achteraf

Controleer dat alle verwachte apparaten in de inventaris staan en online zijn, dat er van elk een recente back-up is en dat een testmelding (apparaat tijdelijk loskoppelen, buiten werktijd) aankomt.
