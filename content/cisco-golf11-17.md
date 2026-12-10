---
id: cisco-business-wireless-mesh
title: Cisco Business Wireless: primary AP en mesh-extenders voor kleine kantoren
category: cisco
subcategory: small-business
description: Zet een Cisco Business Wireless-netwerk op met een primary AP als controller en breid het draadloos uit met mesh-extenders.
kind: procedure
platform: Cisco Business Wireless
difficulty: beginner
tech: [Cisco Business Wireless, Wi-Fi, Mesh, PoE]
tags: [cbw, primary-ap, mesh, extender, small-business, access-point]
wp: [B1-K1-W3]
status: general
source: Cisco Business Wireless documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je bouwt een klein draadloos netwerk zonder aparte wireless controller. Eén access point krijgt de rol van primary AP en beheert de andere. Waar geen netwerkkabel ligt, gebruik je een mesh-extender.

## Rollen

| Rol | Voorbeeldmodellen | Aansluiting |
|---|---|---|
| Primary AP | CBW140AC, CBW145AC, CBW240AC, CBW150AX | bekabeld |
| Overige AP | dezelfde modellen | bekabeld |
| Mesh-extender | CBW141ACM, CBW142ACM, CBW143ACM, CBW151AXM | alleen voeding, draadloze uplink |

Een mesh-extender kan niet als primary AP werken. Controleer vóór aanschaf de levenscyclusstatus van het model bij Cisco en welke firmwareversie de combinatie ondersteunt.

## Primary AP instellen

1. Sluit het eerste AP aan op de switch, met PoE of de passende voedingsadapter, en wacht tot het is opgestart.
2. Verbind een laptop of telefoon met de tijdelijke SSID `CiscoBusiness-Setup`. Het setupwachtwoord staat in de Quick Start Guide.
3. Open `http://ciscobusiness.cisco` of gebruik de app Cisco Business Wireless.
4. Doorloop de wizard: eigen beheerdersaccount, tijdzone, beheer-IP en de eerste SSID met WPA2 of WPA3.
5. Wacht tot het AP herstart en meld opnieuw aan op de webinterface.

## Mesh uitbreiden

1. Schakel mesh in via de webinterface van de primary AP.
2. Noteer het MAC-adres van de extender (op het label).
3. Voeg de extender toe aan de toegestane mesh-apparaten, of keur hem goed in de app.
4. Zet de extender eerst dicht bij een bekabeld AP aan, zodat hij kan joinen en eventueel firmware ophaalt.
5. Verplaats hem daarna naar de eindlocatie, nog ruim binnen goed bereik van een ander AP.

## Aandachtspunten

- Plaats de extender niet midden in de dode zone, maar halverwege tussen het bekabelde AP en die zone.
- Elke draadloze hop kost capaciteit. Beperk het aantal hops en leg bij zwaar gebruik liever een kabel.
- Houd alle access points in hetzelfde beheer-VLAN.
- Met een tweede primary-capable AP op de kabel kan de primary-rol worden overgenomen bij uitval.

## Controle achteraf

- In het overzicht van access points staan alle AP's en extenders als verbonden.
- Controleer per extender via welk parent-AP hij verbindt en hoe sterk dat signaal is.
- Loop met een client door het pand en test op de randen de snelheid en roaming.
- Trek de voeding van de primary AP en kijk of een tweede primary-capable AP het beheer overneemt.
---
id: cisco-cucm-partitions-css-device-pools
title: CUCM-basis: device pools, partitions en calling search spaces
category: cisco
subcategory: collaboration
description: Legt uit hoe CUCM met device pools toestellen groepeert en met partitions en calling search spaces bepaalt wie welke nummers mag bellen.
kind: concept
platform: Cisco Unified Communications Manager
difficulty: gemiddeld
tech: [CUCM, VoIP, Dial plan]
tags: [cucm, device-pool, partition, css, dialplan, belrechten]
wp: [B1-K1-W2]
status: general
source: Cisco Unified Communications Manager documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je begrijpt welke instellingen een toestel via zijn device pool krijgt en waarom het ene toestel wel naar buiten mag bellen en het andere niet.

## Device pool

Een device pool (System > Device Pool) bundelt gemeenschappelijke instellingen voor toestellen, gateways en trunks:

| Onderdeel | Betekenis |
|---|---|
| Cisco Unified CM Group | volgorde van servers waarbij het toestel registreert |
| Date/Time Group | tijdzone en datumnotatie |
| Region | codec en bandbreedte tussen locaties |
| SRST Reference | terugvalrouter als de WAN-verbinding wegvalt |

Een device pool regelt geen belrechten.

## Partitions en CSS

Een **partition** is een label op een bestemming: een directory number, route pattern of translation pattern. Een **calling search space (CSS)** is een geordende lijst van partitions waarin de beller mag zoeken. Beide vind je onder Call Routing > Class of Control.

Een gesprek lukt alleen als de partition van de bestemming in de CSS van de beller staat. Bestemmingen in `<None>` zijn voor iedereen bereikbaar, dus zet daar geen betaalde bestemmingen in.

## Voorbeeld

| CSS | Bevat partitions | Mag bellen |
|---|---|---|
| CSS_Intern | PT_Intern, PT_Alarm | collega's en alarmnummers |
| CSS_Nationaal | PT_Intern, PT_Alarm, PT_Nationaal | ook nationaal |
| CSS_Internationaal | PT_Intern, PT_Alarm, PT_Nationaal, PT_Internationaal | alles |

## Welk patroon wint

1. CUCM zoekt in alle partitions van de CSS naar de meest specifieke match.
2. Zijn twee matches even specifiek, dan wint de partition die het eerst in de lijst staat.

## Line CSS en device CSS

Bij een IP-telefoon worden de CSS van de lijn en van het toestel samengevoegd, waarbij die van de lijn voorgaat. Een veelgebruikte opzet: de device CSS bepaalt via welke gateway het gesprek naar buiten gaat, de line CSS blokkeert met block-patterns wat de gebruiker niet mag.

## Controle achteraf

- Noteer van het testtoestel de device pool, device CSS en line CSS.
- Bel vanaf dat toestel een intern, een nationaal en een geblokkeerd nummer.
- Controleer dat het alarmnummer in elke CSS bereikbaar is, zonder echt te alarmeren: analyseer het met Dialed Number Analyzer (te activeren via Cisco Unified Serviceability).
- Controleer onder Device > Phone dat het toestel bij de bedoelde server is geregistreerd.
---
id: cisco-voice-gateway-dial-peers
title: Dial-peers op een Cisco voice gateway: inkomende en uitgaande gesprekken routeren
category: cisco
subcategory: collaboration
description: POTS- en VoIP-dial-peers configureren met destination-patterns en nummerbewerking, en controleren welke dial-peer wordt gekozen.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, VoIP, SIP, ISDN]
tags: [dial-peer, voice-gateway, destination-pattern, translation-rule, sip, pots]
wp: [B1-K1-W3]
status: general
source: Cisco IOS Voice Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je routeert gesprekken tussen een telefonielijn en een IP-telefonieplatform. Een gesprek door de gateway gebruikt een inkomende en een uitgaande dial-peer.

## Soorten

- **POTS-dial-peer:** wijst naar een fysieke spraakpoort (`port`).
- **VoIP-dial-peer:** wijst naar een IP-bestemming (`session target`).

## Configuratie

Vervang poort en adres door de waarden van je eigen omgeving.

```text
voice translation-rule 1
 rule 1 /^0205550/ /2/
voice translation-profile INKOMEND
 translate called 1
!
dial-peer voice 10 pots
 description PSTN
 translation-profile incoming INKOMEND
 incoming called-number .
 direct-inward-dial
 destination-pattern 0T
 port 0/1/0:15
!
dial-peer voice 100 voip
 description Naar CUCM
 destination-pattern 2...
 session protocol sipv2
 session target ipv4:192.0.2.10
 incoming called-number .
 codec g711alaw
 dtmf-relay rtp-nte
 no vad
```

De vertaalregel maakt van 0205550123 het toestelnummer 2123.

## Patronen en cijfers

| Teken | Betekenis |
|---|---|
| `.` | precies één willekeurig cijfer |
| `T` | variabele lengte, wacht op de interdigit-timeout |
| `[2-4]` | één cijfer uit het bereik |

Een uitgaande POTS-dial-peer verwijdert standaard de expliciet opgegeven cijfers. Bij `0T` gaat de kiesnul er dus af. Wil je dat anders, gebruik dan `forward-digits`, `prefix` of `no digit-strip`.

## Selectie

Uitgaand wint de langste match op `destination-pattern`. Bij gelijke matches telt `preference` (laagste waarde eerst). Matcht inkomend niets, dan gebruikt IOS de standaard dial-peer 0, met instellingen die je niet beheert. Definieer daarom altijd een passende inkomende dial-peer.

## Beveiliging

Beperk onder `voice service voip` met `ip address trusted list` welke adressen gesprekken mogen aanbieden, en sta niet meer uitgaande patronen toe dan nodig. Zo beperk je telefoniefraude.

## Controle achteraf

```text
show dial-peer voice summary
show dialplan number 2123
test voice translation-rule 1 0205550123
show voice call summary
```

Voer daarna een inkomend en een uitgaand testgesprek. Bij problemen helpen `debug voice ccapi inout` en `debug ccsip messages`; zet debugging daarna uit met `undebug all`.
---
id: cisco-unity-connection-voicemail
title: Cisco Unity Connection: voicemailboxen en auto-attendant
category: cisco
subcategory: collaboration
description: Gebruikers van een voicemailbox voorzien en een eenvoudig keuzemenu bouwen met call handlers in Unity Connection.
kind: procedure
platform: Cisco Unity Connection
difficulty: gemiddeld
tech: [Unity Connection, CUCM, VoIP]
tags: [voicemail, unity-connection, call-handler, auto-attendant, keuzemenu, mailbox]
wp: [B1-K1-W3]
status: general
source: Cisco Unity Connection documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je geeft een gebruiker een voicemailbox en maakt een menu zoals "toets 1 voor verkoop, toets 2 voor support". Voorwaarde is dat de koppeling met CUCM al werkt, inclusief een voicemail pilot en voicemail profile.

## Mailbox aanmaken

1. Open Cisco Unity Connection Administration (`https://<server>/cuadmin`).
2. Ga naar Users > Users en kies Add New.
3. Kies een gebruiker met mailbox en het juiste user template.
4. Vul alias, naam en extensie in en sla op.
5. Stel via Edit > Change Password een tijdelijke voicemail-PIN in en laat de gebruiker die bij eerste gebruik wijzigen.

Bestaande CUCM-gebruikers kun je ook importeren via Users > Import Users. Controleer in CUCM dat de lijn het voicemail profile heeft en bij geen gehoor en bezet doorschakelt naar voicemail.

## Auto-attendant bouwen

1. Maak onder Call Management > System Call Handlers per menu en per afdeling een call handler.
2. Neem de begroeting op of upload een geluidsbestand.
3. Stel bij Caller Input per toets de actie in.
4. Koppel een schema voor openingstijden, zodat de Closed-begroeting buiten kantoortijd speelt.
5. Stuur het hoofdnummer naar de handler met een routing rule onder Call Management > Call Routing.

| Toets | Actie |
|---|---|
| 1 | call handler Verkoop |
| 2 | call handler Support |
| 0 | call handler Operator |
| geen invoer | doorverbinden met Operator |

## Aandachtspunten

- Een doorgeschakeld gesprek gebruikt een forwarded routing rule, een rechtstreeks gesprek een direct routing rule. Kies de juiste.
- Beperk met restriction tables en de CSS aan de CUCM-kant naar welke nummers het systeem mag doorverbinden. Anders kan een beller via voicemail betaalde nummers bereiken.
- Houd menu's kort en bied altijd een weg naar een mens.

## Controle achteraf

- Bel een testtoestel, laat een bericht achter en controleer de wachtindicator (MWI).
- Luister het bericht af met de PIN en controleer dat de indicator uitgaat.
- Doorloop elke menutoets, ook geen invoer en een ongeldige toets.
- Test de begroeting buiten openingstijden met een tijdelijk aangepast schema en zet dat daarna terug.
---
id: cisco-expressway-mra
title: Cisco Expressway en Mobile and Remote Access: CUCM bereikbaar zonder VPN
category: cisco
subcategory: collaboration
description: De rol van Expressway-C en Expressway-E bij veilige externe registratie van telefoons en clients op CUCM zonder VPN.
kind: concept
platform: Cisco Expressway / CUCM
difficulty: gevorderd
tech: [Expressway, CUCM, SIP, TLS, DNS]
tags: [expressway, mra, dmz, thuiswerken, certificaten, traversal]
wp: [B1-K1-W2]
status: general
source: Cisco Expressway Mobile and Remote Access documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je begrijpt hoe een Webex App, Jabber-client of ondersteunde IP-telefoon buiten het bedrijfsnetwerk diensten van CUCM gebruikt zonder VPN, en waar je moet kijken als dat niet lukt.

## De twee rollen

| Component | Plaats | Taak |
|---|---|---|
| Expressway-E | DMZ | publiek aanspreekpunt voor clients op internet |
| Expressway-C | intern netwerk | praat met CUCM, IM and Presence en Unity Connection |

Tussen beide staat een Unified Communications traversal zone. Expressway-C zet de verbinding van binnen naar buiten op, zodat de DMZ geen verbindingen naar binnen hoeft te starten voor die zone.

MRA is geen VPN: alleen de ondersteunde samenwerkingsdiensten worden doorgegeven, niet het hele netwerk.

## Wat nodig is

- **DNS extern:** een SRV-record `_collab-edge._tls.<domein>` dat naar Expressway-E wijst.
- **DNS intern:** het SRV-record `_cisco-uds._tcp.<domein>`. Dit mag van buiten niet oplosbaar zijn, anders denkt de client dat hij intern is.
- **Certificaten:** Expressway-E gebruikt een certificaat van een publieke CA die de clients vertrouwen. Namen en trust chains tussen C, E en CUCM moeten kloppen.
- **NTP:** juiste tijd op alle systemen.
- **Firewall:** van internet naar Expressway-E onder meer TCP 8443 (HTTPS), TCP 5061 (SIP over TLS) en voor chat TCP 5222 (XMPP), plus de mediapoorten uit de poortenlijst van jouw versie.

## Verloop bij aanmelden

1. De client zoekt de SRV-records van het domein.
2. Hij vindt alleen het externe record en verbindt met Expressway-E.
3. Het verzoek gaat via de traversal zone naar Expressway-C.
4. Expressway-C stuurt authenticatie en registratie door naar CUCM.

## Typische storingen

| Verschijnsel | Eerst controleren |
|---|---|
| Client vindt geen dienst | SRV-records van buiten |
| Certificaatwaarschuwing | namen, geldigheid, tussencertificaten |
| Wel aanmelden, geen geluid | mediapoorten en NAT-instelling |

## Controle achteraf

```powershell
Resolve-DnsName -Type SRV _collab-edge._tls.voorbeeld.nl
Test-NetConnection expressway.voorbeeld.nl -Port 8443
```

Voer deze test uit vanaf een netwerk buiten de organisatie. Controleer daarna in Expressway onder Status > Unified Communications of de zones actief zijn en bel met een externe client in beide richtingen.
---
id: webex-control-hub-beheer
title: Webex Control Hub: gebruikers, licenties en apparaten beheren
category: cisco
subcategory: collaboration
description: Basisbeheer van een Webex-organisatie, van gebruikers toevoegen en licenties toekennen tot apparaten activeren.
kind: procedure
platform: Webex Control Hub
difficulty: beginner
tech: [Webex, Control Hub, SaaS]
tags: [webex, control-hub, licenties, gebruikersbeheer, apparaten, werkruimte]
wp: [B1-K2-W2]
status: general
source: Webex Help Center | https://help.webex.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je voegt een gebruiker toe, geeft de juiste licenties, koppelt een apparaat en haalt toegang weer netjes weg. Control Hub is de webportal op `https://admin.webex.com`.

## Beheerdersrollen

| Rol | Gebruik |
|---|---|
| Full administrator | alle instellingen |
| Read-only administrator | alleen meekijken |
| User and device administrator | gebruikers en apparaten |

Geef niet iedereen volledige rechten en gebruik meervoudige verificatie voor beheerders. Welke rollen je ziet, hangt af van je abonnement.

## Gebruiker toevoegen

1. Ga naar Users en kies de optie om gebruikers toe te voegen.
2. Voer e-mailadressen handmatig in, upload een CSV-bestand of gebruik directorysynchronisatie.
3. Selecteer de licenties, bijvoorbeeld Meetings, Messaging of Calling.
4. Controleer de status: de gebruiker moet de uitnodiging accepteren of via SSO aanmelden.

Gebruik bij veel gebruikers automatische licentietoewijzing met een sjabloon. Verifieer vooraf het e-maildomein van de organisatie. Wordt de gebruiker gesynchroniseerd uit een directory, wijzig dan de bron en niet alleen Control Hub.

## Apparaten

- **Persoonlijk apparaat:** koppel je aan een gebruiker.
- **Gedeeld apparaat:** koppel je aan een Workspace, bijvoorbeeld een vergaderruimte.

Voeg een apparaat toe onder Devices en genereer een activatiecode. Voer die code in op het apparaat. De code is tijdelijk geldig en hoort niet in een openbaar kanaal.

## Uit dienst

1. Leg vast welke opnamen, ruimtes en nummers moeten worden overgedragen.
2. Deactiveer de gebruiker en haal licenties weg.
3. Maak gekoppelde apparaten vrij.

Let op: een gebruiker verwijderen kan inhoud wissen en is na de hersteltermijn niet terug te draaien. Controleer eerst het bewaarbeleid van de organisatie.

## Controle achteraf

- De gebruiker staat als actief met de bedoelde licenties.
- Het apparaat toont onder Devices de status online.
- De gebruiker kan aanmelden en een testvergadering of testgesprek starten.
- Het licentieoverzicht van de organisatie toont geen overschrijding.
---
id: cisco-ip-telefoon-reset-firmware
title: Cisco IP-telefoon terugzetten naar fabrieksinstellingen en firmware controleren
category: cisco
subcategory: collaboration
description: Een Cisco 7800- of 8800-telefoon resetten via menu of toetsencombinatie en de geladen firmwareversie beoordelen.
kind: troubleshooting
platform: Cisco IP Phone 7800 / 8800 met CUCM
difficulty: beginner
tech: [Cisco IP Phone, CUCM, VoIP]
tags: [factory-reset, firmware, ip-telefoon, 8800, 7800, registratie]
wp: [B1-K2-W1]
status: general
source: Cisco IP Phone Administration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je herstelt een telefoon die niet goed registreert of oude instellingen vasthoudt, en controleert of de juiste firmware draait. Deze stappen gelden voor 7800- en 8800-toestellen met enterprise-firmware. Toestellen met multiplatform-firmware en andere series werken anders.

## Eerst controleren

Noteer vóór de reset het MAC-adres, de statusberichten en de huidige versie:

- Op het toestel: Applications (tandwiel) > Phone information, daar staat de actieve load.
- Via de browser: `http://<ip-van-telefoon>`, onder Device Information. Dit werkt alleen als webtoegang in CUCM aanstaat.

Controleer ook netwerkkabel, PoE, voice-VLAN en DHCP. Een reset helpt niet bij een netwerkfout.

## Resetten via het menu

Ga naar Applications > Admin settings > Reset settings en kies de gewenste reset. Soms moet je het menu eerst ontgrendelen of is het in CUCM uitgeschakeld.

## Resetten met toetsen

**Waarschuwing:** een fabrieksreset wist de lokale instellingen, waaronder netwerkconfiguratie, wifi-profielen, belgeschiedenis en de vertrouwenslijst.

1. Haal de voeding los (bij PoE: de netwerkkabel).
2. Houd `#` ingedrukt en sluit de voeding weer aan.
3. Wacht tot de lampjes van de toetsen na elkaar knipperen en laat `#` los.
4. Toets `123456789*0#` in.
5. Onderbreek de voeding niet terwijl het toestel herstelt.

## Firmware beoordelen

CUCM bepaalt welke load een toestel krijgt:

| Instelling | Plaats |
|---|---|
| Standaard load per model | Device > Device Settings > Device Defaults |
| Afwijkende load voor één toestel | veld Phone Load Name in de telefoonconfiguratie |

Een fabrieksreset zet de firmware niet terug naar de oorspronkelijke versie. Verschilt de actieve load van de verwachte, controleer dan of er een afwijkende naam is ingevuld, of de TFTP-server bereikbaar is en wat de statusberichten melden.

## Controle achteraf

- Het toestel krijgt een IP-adres in het voice-VLAN en het juiste TFTP-adres, bijvoorbeeld via DHCP-optie 150.
- CUCM toont het onder Device > Phone als geregistreerd.
- De actieve load komt overeen met de bedoelde versie.
- Een testgesprek werkt in beide richtingen.
---
id: cisco-industrial-ethernet-ie-switches
title: Cisco Industrial Ethernet-switches (IE-serie): inzet in industriele netwerken
category: cisco
subcategory: hardware
description: Kenmerken van Cisco IE-switches, zoals DIN-rail-montage, REP-ringen en ondersteuning voor industriële protocollen.
kind: reference
platform: Cisco IE-serie, IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IE, REP, PROFINET, EtherNet/IP, PTP]
tags: [industrial-ethernet, din-rail, rep, ot-netwerk, ring, hardware]
wp: [B1-K1-W2]
status: general
source: Cisco Industrial Ethernet Switches | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je weet waarin een industriële switch verschilt van een kantoorswitch, kunt een model kiezen en herkent de basis van een REP-ring.

## Kenmerken

| Kenmerk | Waarom |
|---|---|
| DIN-rail- of rackmontage | past in de schakelkast |
| DC-voeding, vaak dubbel in te voeren | sluit aan op industriële voeding |
| Passieve koeling | geen ventilator die vuil aanzuigt |
| Uitgebreid temperatuurbereik | werkt buiten een serverruimte |
| Alarmcontacten | storing melden aan het besturingssysteem |
| Verwisselbare SD-kaart | snel vervangen met dezelfde configuratie |

Voorbeelden zijn de IE3100-, IE3200-, IE3300- en IE3400-reeksen en de IE9300 voor rackmontage. De IE3400H is bedoeld voor zware omstandigheden buiten een kast. Controleer temperatuur, beschermingsklasse, voeding en licentie altijd in de datasheet van het exacte model.

## Industriële protocollen

Afhankelijk van model en software worden onder meer PROFINET, EtherNet/IP (CIP), PTP (IEEE 1588) en MRP ondersteund. Stem de keuze af op de PLC-leverancier.

## REP-ring

Resilient Ethernet Protocol beveiligt een segment van switches. Eén poort blijft geblokkeerd en gaat open bij een kabelbreuk. Op REP-poorten werkt Spanning Tree niet, dus je moet de topologie bewaken.

```text
! Switch aan het begin van het segment
interface GigabitEthernet1/1
 switchport mode trunk
 rep segment 1 edge primary
!
! Tussenliggende switch, beide ringpoorten
interface GigabitEthernet1/1
 switchport mode trunk
 rep segment 1
```

De andere rand van het segment krijgt `rep segment 1 edge`. Interfacenamen verschillen per model. Configureer in een onderhoudsvenster en houd consoletoegang bij de hand, want een REP-poort kan blokkeren totdat de buurpoort ook is ingesteld.

## Controle achteraf

```text
show rep topology segment 1
show interfaces rep
show environment all
```

Controleer dat de ring compleet is met één geblokkeerde poort. Trek in het onderhoudsvenster één ringkabel los, controleer dat de apparaten bereikbaar blijven en sluit hem weer aan. Test ook of een alarm bij voedingsuitval zichtbaar wordt.
---
id: cisco-catalyst-stackpower
title: Cisco StackPower: voedingen delen binnen een Catalyst-switchstack
category: cisco
subcategory: hardware
description: Werking van StackPower-kabels, het gedeelde power budget en de redundantiemodi op ondersteunde Catalyst-switches.
kind: procedure
platform: Catalyst 9300 / 3850, IOS XE
difficulty: gevorderd
tech: [Catalyst, StackPower, PoE]
tags: [stackpower, voeding, power-budget, redundantie, poe, switchstack]
wp: [B1-K1-W2]
status: general
source: Cisco Catalyst 9300 documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je koppelt de voedingen van meerdere switches tot één gedeelde voorraad vermogen en kiest een redundantiemodus.

## Werking

StackPower gebruikt eigen voedingskabels, los van de StackWise-datakabels. In een ring kunnen maximaal vier switches vermogen delen. Een datastack kan daardoor meerdere power stacks bevatten. Niet elk model ondersteunt het: de Catalyst 9200 en 9300L bijvoorbeeld niet. Controleer de installatiegids.

Bekabel de switches als gesloten ring, zodat één kabelbreuk de power stack niet splitst.

## Modi

| Modus | Gedrag |
|---|---|
| power-shared | al het vermogen is bruikbaar (standaard) |
| redundant | vermogen ter grootte van de grootste voeding blijft gereserveerd |
| strict (toevoeging) | het toegekende budget mag nooit boven het beschikbare vermogen komen |

Bij tekort schakelt load shedding verbruikers uit op volgorde van prioriteit.

## Configuratie

```text
configure terminal
stack-power stack PS1
 mode redundant strict
 exit
stack-power switch 1
 stack PS1
 power-priority switch 5
 power-priority high 10
 power-priority low 20
 end
```

Een lager getal betekent een hogere prioriteit. Herhaal het `stack-power switch`-blok voor elk stacklid. Wijzigingen in de toewijzing worden pas na een herstart van de betrokken switch actief, dus plan een onderhoudsvenster.

Belangrijke PoE-poorten, zoals voor een nood-telefoon, markeer je per interface:

```text
interface GigabitEthernet1/0/1
 power inline port priority high
```

## Rekenen

Tel het systeemverbruik van elke switch en het toegekende PoE-vermogen op en vergelijk dat met de voedingen. Reken in redundante modus de grootste voeding niet mee.

## Controle achteraf

```text
show stack-power
show stack-power budgeting
show stack-power load-shedding
show environment power all
show power inline
```

Controleer dat de topologie als ring wordt getoond, alle switches in de bedoelde power stack zitten, de modus klopt en geen poorten onverwacht zonder PoE staan. Test een uitval van één voeding alleen in een onderhoudsvenster.
---
id: cisco-nxos-feature-checkpoint-rollback
title: NX-OS beheren: features inschakelen en checkpoint-rollback gebruiken
category: cisco
subcategory: datacenter
description: Functies activeren met het feature-commando en configuratiewijzigingen veilig terugdraaien met checkpoints.
kind: procedure
platform: Cisco NX-OS (Nexus)
difficulty: gemiddeld
tech: [NX-OS, Nexus, CLI]
tags: [nx-os, feature, checkpoint, rollback, nexus, wijzigingsbeheer]
wp: [B1-K1-W3]
status: general
source: Cisco Nexus NX-OS configuratiegidsen | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je activeert een functie op een Nexus-switch en legt vooraf een herstelpunt vast, zodat je een mislukte wijziging gecontroleerd terugdraait.

## Features

In NX-OS staan veel functies standaard uit. De bijbehorende commando's verschijnen pas na activatie.

| Commando | Zet aan |
|---|---|
| `feature interface-vlan` | SVI's |
| `feature lacp` | LACP-portchannels |
| `feature vpc` | virtual port-channel |
| `feature hsrp` | gateway-redundantie |
| `feature ospf` | OSPF-routing |

Sommige functies vereisen een licentie.

## Wijzigen met herstelpunt

```text
checkpoint voor-wijziging
show checkpoint summary
configure terminal
feature interface-vlan
interface vlan 20
 ip address 192.0.2.1/24
 no shutdown
end
show feature
```

## Terugdraaien

Bekijk eerst welke commando's de rollback gaat uitvoeren:

```text
show diff rollback-patch running-config checkpoint voor-wijziging
rollback running-config checkpoint voor-wijziging atomic
```

| Optie | Gedrag bij een fout |
|---|---|
| `atomic` | niets wordt toegepast (standaard) |
| `stop-at-first-failure` | stopt bij de eerste fout |
| `best-effort` | slaat fouten over en gaat door |

Een rollback wijzigt de draaiende configuratie. Je kunt daarmee je eigen beheerverbinding verbreken, dus controleer de diff en houd consoletoegang beschikbaar.

## Let op bij uitschakelen

**Waarschuwing:** `no feature <naam>` verwijdert ook de configuratie van die functie. Maak eerst een checkpoint en een externe back-up.

Een checkpoint staat op de switch zelf en vervangt geen back-up op een andere locatie.

## Controle achteraf

```text
show feature
show checkpoint summary
show diff rollback-patch running-config checkpoint voor-wijziging
```

Na een rollback hoort de diff geen relevante verschillen meer te tonen. Test het verkeer en de beheertoegang. Sla pas daarna op met `copy running-config startup-config`.
