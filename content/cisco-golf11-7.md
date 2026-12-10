---
id: cisco-archive-log-config-wijzigingen
title: Configuratiewijzigingen per gebruiker loggen met archive log config
category: cisco
subcategory: beheer en hardware
description: Leg op Cisco IOS vast wie welk configuratiecommando invoerde en stuur die meldingen naar een syslogserver.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Archive, Syslog]
tags: [archive, log config, syslog, audit, wijzigingsbeheer, parser, accountability]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Cisco IOS System Management Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je richt de configuratielogger in, zodat bij een storing te achterhalen is wie welk commando heeft ingevoerd. De logger registreert commando's uit de configuratiemodus, geen `show`-commando's.

## Voorwaarde: persoonlijke accounts

Een log is alleen bruikbaar als beheerders met een eigen account inloggen, lokaal of via AAA (RADIUS/TACACS+). Bij een gedeeld account zie je niet welke persoon iets deed.

## Logger inschakelen

```cisco change
configure terminal
archive
 log config
  logging enable
  logging size 500
  hidekeys
  notify syslog contenttype plaintext
 end
```

| Commando | Werking |
| --- | --- |
| `logging enable` | Start het registreren |
| `logging size` | Aantal regels dat lokaal in het geheugen blijft |
| `hidekeys` | Verbergt wachtwoorden en sleutels in de log |
| `notify syslog` | Maakt van elk commando een syslogmelding |

## Naar syslog sturen

```cisco change
configure terminal
service timestamps log datetime msec localtime show-timezone
logging host 192.168.10.50
logging trap informational
end
```

De meldingen hebben severity 5, dus trapniveau `informational` (6) of `notifications` (5) neemt ze mee. Stel ook NTP in, anders kun je tijdstippen niet vergelijken tussen apparaten.

## Voorbeeld

```cisco output
%PARSER-5-CFGLOG_LOGGEDCMD: User:jdevries  logged command:interface GigabitEthernet0/1
%PARSER-5-CFGLOG_LOGGEDCMD: User:jdevries  logged command:shutdown
```

## Aandachtspunten

- De lokale log staat in het werkgeheugen en is na een herstart leeg. De syslogserver is je blijvende bewijs.
- Gewoon syslogverkeer (UDP 514) is niet versleuteld. Houd het in een beheernetwerk.
- Iemand met voldoende rechten kan de logger uitzetten. Dat commando wordt zelf nog gelogd, dus laat de syslogserver daarop alarmeren.

## Controle achteraf

```cisco safe
show archive log config all
show archive log config statistics
show logging
```

Voer een onschuldige wijziging uit, zoals een poortbeschrijving, en controleer of de regel met jouw gebruikersnaam op de syslogserver verschijnt.
---
id: cisco-9800-wlc-tags-profielen
title: Cisco Catalyst 9800 WLC: policy tag, site tag en RF tag uitgelegd
category: cisco
subcategory: wireless
description: Uitleg van het model met profielen en tags op de Catalyst 9800 en hoe een access point zijn instellingen krijgt.
kind: concept
platform: Cisco IOS XE (Catalyst 9800)
difficulty: gevorderd
tech: [Cisco, Catalyst 9800, WLAN]
tags: [9800, wlc, policy tag, site tag, rf tag, profielen, access point]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: Cisco Catalyst 9800 Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je begrijpt hoe een 9800-controller bepaalt welke SSID's, VLAN's en radio-instellingen een access point krijgt, en je kunt een AP de juiste drie tags geven.

## Profielen en tags

Een profiel bevat instellingen. Een tag bundelt profielen. Elk AP heeft precies één tag van elk soort.

| Tag | Verwijst naar | Bepaalt |
| --- | --- | --- |
| Policy tag | WLAN-profiel gekoppeld aan policy-profiel | Welke SSID's, met welk VLAN, QoS en ACL |
| Site tag | AP join-profiel en eventueel flex-profiel | Lokaal (central) of FlexConnect, en AP-beheerinstellingen |
| RF tag | RF-profiel per frequentieband | Datarates, zendvermogen en kanaalgrenzen |

Zonder eigen keuze krijgt een AP `default-policy-tag`, `default-site-tag` en `default-rf-tag`. De standaard policy tag koppelt niet vanzelf elk WLAN, wat een veelgemaakte oorzaak is van een online AP zonder SSID.

## Voorbeeldconfiguratie

Uitgangspunt: WLAN-profiel `WL-KANTOOR` bestaat al, inclusief beveiliging.

```cisco change
configure terminal
wireless profile policy PP-KANTOOR
 vlan 20
 no shutdown
 exit
wireless tag policy PT-KANTOOR
 wlan WL-KANTOOR policy PP-KANTOOR
 exit
wireless tag site ST-HOOFDKANTOOR
 ap-profile default-ap-join
 exit
ap 0011.2233.4455
 policy-tag PT-KANTOOR
 site-tag ST-HOOFDKANTOOR
 rf-tag default-rf-tag
 end
```

Het MAC-adres bij `ap` is het Ethernet-MAC-adres van het access point.

## Aandachtspunten

- Een andere tag toewijzen laat het AP opnieuw verbinden. Clients vallen kort weg.
- Voor een filiaal met lokale switching gebruik je een eigen site tag met `no local-site` en een flex-profiel.
- In de webinterface vind je dit onder Configuration, Tags & Profiles. Toewijzen per AP kan bij Configuration, Wireless, Access Points.
- Geef tags herkenbare namen per locatie of functie, zodat een collega de opzet kan volgen.

## Controle achteraf

```cisco safe
show ap tag summary
show wireless tag policy detailed PT-KANTOOR
show wlan summary
```

Controleer dat bij het AP de bedoelde tags staan, met als bron een statische toewijzing, en dat een testclient een adres uit VLAN 20 krijgt.
---
id: cisco-ap-join-proces-troubleshooting
title: Cisco lightweight access point maakt geen verbinding met de WLC: join-proces en diagnose
category: cisco
subcategory: wireless
description: De stappen van discovery tot join van een lightweight AP en een aanpak om te vinden waar het misgaat.
kind: troubleshooting
platform: Cisco AP / Catalyst 9800
difficulty: gevorderd
tech: [Cisco, CAPWAP, WLAN]
tags: [capwap, ap join, discovery, dhcp optie 43, dtls, wlc, troubleshooting]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Cisco Wireless troubleshooting-documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je volgt het join-proces van een AP stap voor stap en bepaalt in welke fase het blijft hangen.

## Fasen

1. Het AP krijgt stroom en een IP-adres.
2. Discovery: het zoekt controllers en stuurt een CAPWAP Discovery Request.
3. Er wordt een DTLS-tunnel met certificaten opgebouwd.
4. Join: de controller accepteert of weigert het AP.
5. Zo nodig downloadt het AP nieuwe software en herstart.
6. Configuratie wordt geladen en het AP komt in de status Registered.

Een AP vindt de controller via eerder bekende of vooraf ingestelde controllers, DHCP-optie 43, de DNS-naam `CISCO-CAPWAP-CONTROLLER.<domein>` of een broadcast in het eigen subnet.

## Optie 43 op een IOS-DHCP-server

De waarde is `f1`, dan de lengte (4 bytes per controller) en dan het IP-adres in hex. Voor 10.10.10.5:

```cisco change
configure terminal
ip dhcp pool AP-VLAN
 network 10.10.20.0 255.255.255.0
 default-router 10.10.20.1
 option 43 hex f104.0a0a.0a05
end
```

## Symptoom en oorzaak

| Symptoom | Controleer |
| --- | --- |
| Geen IP-adres | PoE, VLAN op de switchpoort, DHCP-scope |
| IP-adres, geen discovery-antwoord | Optie 43, DNS, routering, firewall op UDP 5246 en 5247 |
| DTLS mislukt | Tijd op de controller, certificaten, trustpoint van de management-interface |
| Join geweigerd | AP-autorisatielijst, landcode en regulatory domain, licentie- of AP-limiet |
| Herstartlus | Download mislukt of AP-model niet ondersteund door deze versie |

## Op het AP zelf

Via de console kun je een controller handmatig opgeven:

```cisco change
capwap ap primary-base WLC01 10.10.10.5
```

## Controle achteraf

```cisco safe
show ap summary
show wireless stats ap join summary
show wireless country configured
show clock
```

Deze commando's draai je op de 9800. In de join-statistieken zie je de reden van de laatste mislukte poging. Op het AP toont `show capwap client rcb` met welke controller het verbonden is. Na herstel moet het AP als Registered in de AP-lijst staan en daar blijven.
---
id: cisco-ewc-embedded-wireless-controller
title: Cisco Embedded Wireless Controller op een Catalyst 9100 access point
category: cisco
subcategory: wireless
description: Hoe een Catalyst 9100 access point de controllerfunctie vervult voor kleine locaties zonder aparte WLC.
kind: concept
platform: Cisco Embedded Wireless Controller (Catalyst 9100)
difficulty: gemiddeld
tech: [Cisco, EWC, WLAN]
tags: [ewc, embedded wireless controller, catalyst 9100, filiaal, flexconnect, access point]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Cisco Embedded Wireless Controller documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je kunt beoordelen of een Embedded Wireless Controller (EWC) past bij een kleine locatie en weet waar je bij de opzet op let.

## Werking

Bij EWC draait de controllersoftware (IOS XE) op een van de access points. Dat AP bedient zelf clients en beheert daarnaast de andere AP's, die er via CAPWAP mee verbinden. Je hebt geen aparte controller nodig.

Clientverkeer wordt lokaal geschakeld, zoals bij FlexConnect: het gaat op elk AP direct het LAN in. De switchpoort van een AP is daarom meestal een trunk met het AP-beheernetwerk als native VLAN en de client-VLAN's getagd.

## Vergelijking

| Eigenschap | EWC | Catalyst 9800-appliance of -VM | Meraki MR |
| --- | --- | --- | --- |
| Controller | Op een AP | Apart apparaat of VM | In de cloud |
| Schaal | Kleine locatie | Middel tot zeer groot | Verspreide locaties |
| Beheer | Lokale GUI/CLI | Centraal | Dashboard |

> [!VERIFIEER] Niet elk 9100-model kan EWC draaien en het maximum aantal AP's en clients hangt af van het model van het actieve AP. Nieuwere Wi-Fi 6E- en Wi-Fi 7-modellen ondersteunen dit over het algemeen niet. Controleer de datasheet en de levensfase van het product voor je bestelt.

## Opzet in stappen

1. Controleer of het AP een EWC-image heeft of omgezet kan worden. Op het AP laat `show version` het imagetype zien.
2. Sluit het AP aan op het juiste VLAN met PoE en voldoende vermogen.
3. Doorloop de eerste installatie via het provisioning-netwerk of de console: beheeradres, landcode, beheeraccount met `<wachtwoord>` en een eerste WLAN.
4. Sluit de overige AP's aan in hetzelfde beheer-VLAN.

## Uitval

Zet minstens twee EWC-geschikte AP's neer. Valt het actieve AP uit, dan neemt een ander geschikt AP in hetzelfde Layer 2-netwerk de controllerrol over. Bewaar daarnaast een configuratieback-up buiten het AP.

## Controle achteraf

```cisco safe
show ap summary
show wlan summary
show wireless client summary
```

Alle AP's staan als Registered vermeld en een testclient krijgt een adres uit het bedoelde VLAN. Test op een rustig moment ook de overname door het actieve AP los te koppelen.
---
id: cisco-rrm-cleanair-concept
title: Cisco RRM en CleanAir: automatische kanaal- en zendvermogenkeuze
category: cisco
subcategory: wireless
description: Hoe Radio Resource Management en CleanAir de radio-omgeving meten en kanalen en zendvermogen bijstellen.
kind: concept
platform: Cisco IOS XE (Catalyst 9800)
difficulty: gevorderd
tech: [Cisco, RRM, CleanAir]
tags: [rrm, cleanair, interferentie, dca, tpc, kanalen, zendvermogen]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Cisco Radio Resource Management documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je begrijpt wat de controller automatisch aan de radio's aanpast en kunt die keuzes controleren.

## Onderdelen van RRM

AP's horen elkaar via periodieke buurberichten. Controllers in dezelfde RF-groep gebruiken die metingen samen, waarbij een groepsleider de berekening doet.

| Functie | Taak |
| --- | --- |
| DCA (Dynamic Channel Assignment) | Kiest kanalen op basis van onder meer buren, belasting en ruis |
| TPC (Transmit Power Control) | Verlaagt of verhoogt zendvermogen om overlap te beperken |
| Coverage hole detection | Merkt clients met zwak signaal op en kan het vermogen verhogen |

## CleanAir

CleanAir gebruikt spectrumanalyse in de AP-hardware om ook niet-wifi-storingsbronnen te herkennen, zoals magnetrons, Bluetooth-apparatuur en videozenders. Per kanaal ontstaat een Air Quality-waarde van 1 tot 100, waarbij hoger beter is. Met Event Driven RRM kan een AP bij zware storing direct van kanaal wisselen, zonder op de volgende DCA-ronde te wachten.

## Inschakelen

```cisco change
configure terminal
ap dot11 24ghz cleanair
ap dot11 5ghz cleanair
end
```

## Grenzen van automatisering

- RRM lost geen slecht ontwerp op. Te weinig of verkeerd geplaatste AP's blijven een dekkingsprobleem.
- Stel in RF-profielen een minimum en maximum zendvermogen in, zodat TPC niet doorschiet. Houd het vermogen in de buurt van wat clients zelf kunnen terugzenden.
- Veel kanaalwissels verstoren gevoelige clients. Zoek dan de storingsbron in plaats van de gevoeligheid steeds te verhogen.
- Op 5 GHz kan een AP een DFS-kanaal verlaten na radardetectie. Dat is wettelijk verplicht gedrag.

## Controle achteraf

```cisco safe
show ap dot11 5ghz channel
show ap dot11 5ghz txpower
show ap dot11 5ghz group
show ap dot11 5ghz cleanair air-quality summary
show ap dot11 5ghz cleanair device type all
```

Vergelijk de kanalen van naburige AP's en bekijk of CleanAir een storingsbron meldt op de plek waar gebruikers klagen. Bevestig het resultaat met een meting ter plaatse.
---
id: cisco-meraki-dashboard-basis
title: Cisco Meraki: cloudbeheerde netwerken, organisaties en het dashboard
category: cisco
subcategory: meraki
description: De opbouw van het Meraki-dashboard, van apparaten claimen tot netwerken, templates en beheerdersrechten.
kind: concept
platform: Cisco Meraki
difficulty: beginner
tech: [Cisco, Meraki, Cloudbeheer]
tags: [meraki, dashboard, organisatie, claimen, templates, beheerders, cloud]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Cisco Meraki Documentation | https://documentation.meraki.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je kent de structuur van het dashboard en kunt een nieuw apparaat in de juiste omgeving in gebruik nemen.

## Hiërarchie

| Niveau | Inhoud |
| --- | --- |
| Organisatie | Inventaris, licenties, beheerders en templates van een klant of bedrijf |
| Netwerk | Meestal een locatie, met de instellingen voor de apparaten daar |
| Apparaat | MX (security/WAN), MS (switch), MR (access point), MV (camera) en andere |

Beheer gebeurt in de cloud. Gebruikersverkeer loopt niet via het dashboard. Valt de verbinding met de cloud weg, dan blijven apparaten met hun laatste configuratie werken, maar je kunt ze tijdelijk niet op afstand wijzigen.

## Apparaat in gebruik nemen

1. Claim het apparaat in de organisatie met serienummer of ordernummer.
2. Controleer of er een passende licentie is.
3. Maak via Organization, Create network een netwerk aan, of kies een bestaand netwerk.
4. Voeg het apparaat uit de inventaris toe aan dat netwerk.
5. Sluit het aan met internettoegang. Het haalt zelf configuratie en firmware op.

De benodigde uitgaande poorten staan in het dashboard onder Help, Firewall info.

## Configuratietemplates

Met een configuratietemplate geef je meerdere vestigingen dezelfde instellingen. Je koppelt netwerken aan de template en wijzigingen werken door in alle gekoppelde netwerken. Test een wijziging daarom eerst op een proefnetwerk. Het koppelen of ontkoppelen van een bestaand netwerk kan lokale instellingen veranderen.

## Beheerdersrechten

Rechten geef je op organisatie- of netwerkniveau, met onder meer volledige toegang of alleen lezen. Geef iedere beheerder een persoonlijk account, beperk rechten tot wat nodig is en dwing tweefactorauthenticatie af. Zorg voor minstens twee organisatiebeheerders, zodat je niet buitengesloten raakt.

> [!LET OP] Een apparaat uit een netwerk of organisatie verwijderen haalt de configuratie weg en kan een locatie onbereikbaar maken. Controleer vooraf het serienummer.

## Controle achteraf

- Het apparaat staat online in het netwerk met de juiste naam en firmwareversie.
- Organization, Change log toont de uitgevoerde wijzigingen met de naam van de beheerder.
- De licentiestatus van de organisatie meldt geen tekort.
---
id: cisco-meraki-mx-auto-vpn
title: Meraki MX Auto VPN: vestigingen koppelen met site-to-site VPN
category: cisco
subcategory: meraki
description: Werking en inrichting van Auto VPN tussen MX-appliances in hub-and-spoke- of full-mesh-opstelling.
kind: procedure
platform: Cisco Meraki MX
difficulty: gemiddeld
tech: [Cisco, Meraki, VPN]
tags: [meraki, mx, auto vpn, site-to-site, hub and spoke, full mesh, sd-wan]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: Cisco Meraki Documentation | https://documentation.meraki.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je koppelt vestigingen binnen één Meraki-organisatie met versleutelde tunnels en kiest daarbij de passende topologie.

## Werking

Elke MX meldt zich bij de Meraki-cloud met zijn publieke adres en poort. De cloud geeft die gegevens aan de andere deelnemers, helpt bij het passeren van NAT en regelt de sleutels. Daarna loopt het IPsec-verkeer rechtstreeks tussen de appliances.

## Topologie

| Rol | Bouwt tunnels naar | Gebruik |
| --- | --- | --- |
| Hub (Mesh) | Alle andere hubs, en spokes die deze hub kiezen | Hoofdkantoor, datacenter |
| Spoke | Alleen de ingestelde hubs | Filialen |

Full mesh (alles hub) geeft directe paden, maar het aantal tunnels groeit snel: 10 locaties geven al 45 koppelingen. Voor veel filialen is hub-and-spoke overzichtelijker en lichter voor kleine modellen.

## Instellen

1. Controleer dat de subnetten per locatie uniek zijn. Overlappende reeksen geven routeringsproblemen.
2. Open per netwerk Security & SD-WAN, Site-to-site VPN.
3. Zet het hoofdkantoor op Hub (Mesh).
4. Zet filialen op Spoke en kies de hubs in volgorde van voorkeur.
5. Schakel per lokaal subnet in of het in de VPN meedoet. Laat gastnetwerken uitgeschakeld.
6. Kies split tunnel (alleen VPN-subnetten door de tunnel) of de standaardroute via de hub (full tunnel).
7. Sla de wijzigingen op.

Full tunnel centraliseert filtering, maar belast de internetlijn en MX van de hub zwaarder.

## Problemen

- Blijft een tunnel uit, controleer dan of een tussenliggende firewall het uitgaande UDP-verkeer toestaat (zie Help, Firewall info).
- Bij lastige NAT kun je bij NAT traversal handmatig een vaste poort instellen met bijbehorende port forwarding.
- Een VPN naar een niet-Meraki-apparaat is geen Auto VPN. Dat richt je apart in als IPsec-peer met parameters aan beide kanten.

## Controle achteraf

- Security & SD-WAN, VPN status toont alle peers als bereikbaar.
- Ping vanaf een client in het filiaal een server in een gedeeld subnet.
- Controleer dat een uitgesloten subnet niet bereikbaar is vanaf de andere kant.
---
id: cisco-meraki-mr-ssid-splash
title: Meraki MR: SSID's, gastnetwerk en splash pages inrichten
category: cisco
subcategory: meraki
description: SSID's, isolatie van gasten en een splash page instellen op Meraki-access points.
kind: procedure
platform: Cisco Meraki MR
difficulty: beginner
tech: [Cisco, Meraki, WLAN]
tags: [meraki, mr, ssid, gastnetwerk, splash page, client isolatie, wifi]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: Cisco Meraki Documentation | https://documentation.meraki.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je maakt een gastnetwerk dat internet biedt, maar niet bij interne systemen kan.

## SSID aanmaken

1. Open Wireless, SSIDs en schakel een vrije SSID in.
2. Geef een herkenbare naam, bijvoorbeeld Bedrijf-Gast.
3. Open Access control voor die SSID.
4. Kies de beveiliging: wachtwoord (`<wachtwoord>`), enterprise met RADIUS (voor medewerkers) of open.

Een open netwerk met splash page versleutelt het radioverkeer niet. Gebruik waar mogelijk een wachtwoord of Enhanced Open.

## Adressering en isolatie

| Modus | Clients krijgen adres van | Geschikt voor |
| --- | --- | --- |
| NAT mode | Het access point zelf | Eenvoudig gastnetwerk, clients onderling gescheiden |
| Bridge mode | DHCP-server in het LAN of VLAN | Eigen gast-VLAN of toegang tot LAN-diensten |

Bij bridge mode plaats je gasten in een apart VLAN, zet je dat VLAN op de trunk naar het AP en schakel je Layer 2 LAN isolation in. Filteren tussen VLAN's doe je daarnaast op de router of MX.

Stel onder Wireless, Firewall & traffic shaping voor de gast-SSID de regel voor toegang tot het lokale LAN op Deny. Beperk daar eventueel ook de bandbreedte per client.

## Splash page

1. Kies bij Access control een splash-optie, zoals click-through (akkoord geven) of aanmelden met een account.
2. Pas onder Wireless, Splash page de tekst en het logo aan.
3. Stel in hoe vaak een gast de pagina opnieuw ziet.

Moet een site al vóór het akkoord bereikbaar zijn, dan zet je die in de walled garden. Verzamel je persoonsgegevens via de pagina, vraag dan niet meer dan nodig en vermeld wat ermee gebeurt (AVG).

## Controle achteraf

- Verbind met een testtoestel: de splash page verschijnt en na akkoord werkt internet.
- Probeer een intern IP-adres, zoals een printer of bestandsserver. Dat moet mislukken.
- Verbind een tweede toestel en controleer dat de gasten elkaar niet bereiken.
- Controleer in het clientoverzicht van het netwerk op welke SSID en in welk VLAN het toestel zit.
---
id: cisco-business-cbs-webinterface
title: Cisco Business-switches (CBS) beheren via de webinterface
category: cisco
subcategory: switching
description: Een Cisco Business-switch voor het mkb via de GUI configureren en de verschillen met IOS.
kind: procedure
platform: Cisco Business Switching (CBS220/250/350)
difficulty: beginner
tech: [Cisco Business, Switching, VLAN]
tags: [cbs, cisco business, webinterface, mkb, vlan, startup configuratie]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: Cisco Business Switch Administration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je neemt een CBS-switch in gebruik, maakt een VLAN aan en zorgt dat de instelling een herstart overleeft.

## Eerste toegang

De switch vraagt een adres via DHCP. Zonder DHCP-server gebruikt hij een standaardadres, meestal 192.168.1.254. Zet je laptop in hetzelfde subnet, open dat adres in de browser en meld je aan met de gegevens uit de quick start guide. Stel direct een eigen sterk `<wachtwoord>` in en geef de switch een vast beheeradres.

Kies zo nodig de weergave Advanced, want de basisweergave verbergt opties. CBS110-modellen zijn unmanaged en hebben geen beheerinterface.

## VLAN en poorten instellen

1. Maak onder VLAN Management, VLAN Settings het VLAN aan, bijvoorbeeld 20.
2. Zet onder Interface Settings de eindpuntpoort op Access en de uplink op Trunk.
3. Wijs onder Port VLAN Membership de VLAN's toe: untagged op de accesspoort, tagged op de trunk.
4. Klik op Apply.

## Opslaan

Apply wijzigt alleen de running configuratie. Klik daarna op het opslagpictogram, of kopieer onder Administration, File Management, File Operations de running naar de startup configuratie. Download ook een kopie als back-up.

## Verschillen met IOS

| Onderwerp | CBS | Catalyst met IOS XE |
| --- | --- | --- |
| Primaire beheerwijze | Webinterface | CLI, automatisering |
| CLI | Beperkt of afwijkend, afhankelijk van de serie | Volledige IOS-syntax |
| SSH | Vaak eerst inschakelen | Configureren via CLI |
| Routering | Beperkt, vooral statisch | Uitgebreid |

Ga er niet van uit dat IOS-commando's werken. Zoek de CLI-gids van jouw serie op. Wil je SSH gebruiken, schakel de dienst dan in onder Security, TCP/UDP Services en laat Telnet uit.

## Controle achteraf

- Een client op de accesspoort krijgt een adres uit VLAN 20.
- De MAC-adrestabel toont de client in het juiste VLAN.
- Herstart de switch op een rustig moment en controleer dat VLAN en poortinstellingen behouden zijn.
- Het beheeradres is bereikbaar en het standaardwachtwoord werkt niet meer.
---
id: cisco-ip-telefoon-opstartproces
title: Opstartproces van een Cisco IP-telefoon: PoE, CDP, DHCP-optie 150, TFTP en registratie
category: cisco
subcategory: voice
description: De opstartstappen van een Cisco IP-telefoon, zodat je ziet in welke fase een registratieprobleem ontstaat.
kind: troubleshooting
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco, VoIP, PoE]
tags: [ip-telefoon, poe, cdp, dhcp optie 150, tftp, registratie, voice vlan]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Cisco Unified Communications documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je volgt de opstartvolgorde en controleert per stap waar een telefoon blijft steken.

## Volgorde

| Stap | Wat gebeurt er | Fout wijst op |
| --- | --- | --- |
| 1. PoE | Switch detecteert de telefoon en levert stroom | Geen PoE-poort, budget op, kabel |
| 2. CDP of LLDP-MED | Telefoon leert het voice VLAN | Voice VLAN ontbreekt, CDP uit |
| 3. DHCP | Adres, gateway en TFTP-server (optie 150) | Scope, relay, optie 150 |
| 4. TFTP | Vertrouwenslijst, firmware en configuratiebestand (`SEP<MAC>.cnf.xml`) | Routering, firewall, telefoon onbekend |
| 5. Registratie | Aanmelden bij CUCM of CME via SIP of SCCP | Dial-plan, apparaatregistratie, poorten |

## Switchpoort

```cisco change
configure terminal
interface GigabitEthernet1/0/5
 switchport mode access
 switchport access vlan 10
 switchport voice vlan 20
 spanning-tree portfast
end
```

## DHCP op een IOS-router

```cisco change
configure terminal
ip dhcp pool VOICE
 network 10.0.20.0 255.255.255.0
 default-router 10.0.20.1
 option 150 ip 10.0.5.10
end
```

Optie 150 is Cisco-specifiek en kan meerdere TFTP-serveradressen bevatten. Optie 66 is het algemene alternatief voor één servernaam. Staat de DHCP-server in een ander subnet, stel dan `ip helper-address` in op de voice-SVI.

## Tips bij diagnose

- Op de telefoon vind je bij de netwerkinstellingen het VLAN, IP-adres en TFTP-adres, en bij de statusmeldingen TFTP-fouten.
- Krijgt de telefoon een adres uit VLAN 10, dan heeft hij het voice VLAN niet geleerd.
- Blijft hij op Registering staan, controleer dan of zijn MAC-adres in de telefooncentrale bekend is en of het protocol (SIP of SCCP) bij de geladen firmware past.

## Controle achteraf

```cisco safe
show power inline GigabitEthernet1/0/5
show cdp neighbors GigabitEthernet1/0/5 detail
show interfaces GigabitEthernet1/0/5 switchport
show ip dhcp binding
```

Op CUCME toont `show ephone registered` de geregistreerde SCCP-toestellen. Rond af met een testgesprek in beide richtingen.
