---
id: cisco-secure-email-gateway
title: Cisco Secure Email Gateway: spam, phishing en malware in e-mail tegenhouden
category: cisco
subcategory: security-producten
description: Begrijp de mailflow, de filterlagen en de quarantaine van de Cisco Secure Email Gateway voordat je regels aanpast.
kind: concept
platform: Cisco Secure Email Gateway (AsyncOS)
difficulty: gemiddeld
tech: [Cisco Secure Email, AsyncOS, SMTP, E-mailbeveiliging]
tags: [e-mail, spam, phishing, quarantaine, mailflow]
wp: [B1-K3-W1, P2-K1-W1]
status: general
source: Cisco Secure Email Gateway | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De Cisco Secure Email Gateway staat tussen het internet en je mailserver. Inkomende en uitgaande berichten gaan eerst door de gateway, die spam, phishing en malware filtert voordat een bericht de gebruiker bereikt. Dit artikel beschrijft de route die een bericht aflegt en welke filterlagen daarbij een rol spelen.

## Mailflow

Een inkomend bericht doorloopt in hoofdlijnen deze stappen:

| Stap | Onderdeel | Wat er gebeurt |
| --- | --- | --- |
| 1 | Listener | Neemt SMTP-verbindingen aan op een interface en poort. |
| 2 | HAT (Host Access Table) | Beoordeelt de verbindende host, onder meer op IP-reputatie, en accepteert, vertraagt of weigert de verbinding. |
| 3 | RAT (Recipient Access Table) | Bepaalt op een publieke listener voor welke domeinen of ontvangers mail wordt aangenomen. |
| 4 | Scanning | Message filters, anti-spam, antivirus, malwarecontrole, content filters en outbreak filters beoordelen het bericht. |
| 5 | Actie | Het bericht wordt afgeleverd, in quarantaine geplaatst of verwijderd. |

Quarantaine is een tijdelijke opslag. Een beheerder bekijkt daar verdachte berichten en kan ze vrijgeven of verwijderen. Zo voorkom je dat een terechte mail verloren gaat.

Met deze CLI-commando's bekijk je de status van de appliance en de configuratie:

```text safe
status
showconfig
```

Een wijziging in het beleid wordt pas actief na een commit (in de CLI `commit`, in de webinterface de knop om wijzigingen vast te leggen). Controleer dit voordat je de sessie afsluit.

> [!VERIFIEER]
> De exacte menu's en opties verschillen per AsyncOS-versie. Raadpleeg de documentatie van je eigen versie voordat je filterregels aanpast.

## Veelgemaakte fouten

- **Te strakke filters**: een te agressieve anti-spaminstelling zet legitieme zakelijke mail in quarantaine. Controleer de quarantaine regelmatig.
- **Geen commit**: wijzigingen blijven zonder commit niet van kracht.
- **Open relay**: als de HAT of RAT te ruim staat, kunnen externe afzenders via de gateway naar externe ontvangers sturen. Sta relaying alleen toe voor je eigen mailservers.

## Controle achteraf

Stuur een gewone zakelijke mail en een testbericht met de header `X-Advertisement: spam`, die de anti-spamscan van Cisco als test herkent (controleer dit in de documentatie van je versie). Controleer in Message Tracking of de mail-logs dat het testbericht als spam wordt behandeld en dat de zakelijke mail gewoon aankomt.

---
id: cisco-ise-device-administration-tacacs
title: Cisco ISE als TACACS+-server voor apparaatbeheer: command sets en shell profiles
category: cisco
subcategory: nac
description: Laat Cisco ISE de inlog- en commandoautorisatie van switches en routers regelen via TACACS+ en leg elke beheerhandeling vast.
kind: procedure
platform: Cisco IOS / IOS XE met Cisco ISE
difficulty: gevorderd
tech: [Cisco ISE, TACACS+, AAA, Cisco IOS]
tags: [tacacs+, aaa, command sets, shell profile, beheertoegang]
wp: [B1-K3-W2, P2-K2-W1]
status: general
source: Cisco Identity Services Engine | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met TACACS+ bepaal je centraal wie op een switch of router mag inloggen en welke commando's die persoon mag uitvoeren. In Cisco ISE heet deze functie Device Administration. Inlogpogingen en commando's worden vastgelegd, wat handig is bij een audit. In dit artikel stel je een switch in voor TACACS+, met lokale terugval als ISE niet bereikbaar is.

## Voorbereiding in ISE

Controleer dat de licentie voor Device Administration aanwezig is en dat de Device Admin Service op de PSN aanstaat. Voeg de switch toe als netwerkapparaat met een TACACS+-gedeelde sleutel. Maak daarna onder **Work Centers > Device Administration**:

- een **TACACS Profile** (shell profile) dat het privilegeniveau bepaalt;
- een **Command Set** met toegestane of geweigerde commando's, bijvoorbeeld alleen `show` voor de helpdesk;
- een regel in de **Device Admin Policy Sets** die een gebruikersgroep aan beide koppelt.

## Configuratie op de switch

Sla eerst de huidige configuratie op, plan een herstart als vangnet en houd een tweede sessie open.

```cisco change
write memory
reload in 15
configure terminal
username lokaleadmin privilege 15 secret <wachtwoord>
aaa new-model
tacacs server ISE-PSN-01
 address ipv4 10.10.10.50
 key <wachtwoord>
 exit
aaa group server tacacs+ ISE-TACACS
 server name ISE-PSN-01
 exit
aaa authentication login default group ISE-TACACS local
aaa authorization exec default group ISE-TACACS local if-authenticated
aaa authorization commands 1 default group ISE-TACACS local if-authenticated
aaa authorization commands 15 default group ISE-TACACS local if-authenticated
aaa accounting exec default start-stop group ISE-TACACS
aaa accounting commands 1 default start-stop group ISE-TACACS
aaa accounting commands 15 default start-stop group ISE-TACACS
end
```

Test nu in een nieuwe sessie. Sla pas op als inloggen en autorisatie werken:

```cisco change
reload cancel
write memory
```

Het lokale account is de noodtoegang. De methode `local` wordt alleen gebruikt als de TACACS+-server niet antwoordt, niet als ISE een inlog afwijst.

## Veelgemaakte fouten

- **Geen lokaal account**: als ISE uitvalt, kun je niet meer inloggen.
- **Verkeerd serveradres**: controleer dat de switch de PSN bereikt op TCP 49.
- **Gedeelde sleutel afwijkend**: de sleutel op de switch moet exact gelijk zijn aan die in ISE.
- **Te vroeg opslaan**: dan herstelt de geplande herstart een foute configuratie niet.

## Controle achteraf

Test de authenticatie met een ISE-gebruiker:

```cisco safe
test aaa group ISE-TACACS <gebruiker> <wachtwoord> legacy
show tacacs
```

Log daarna in met een gebruiker die alleen `show` mag gebruiken en probeer een configuratiecommando. Dat moet worden geweigerd en in de TACACS-logs van ISE terugkomen.

---
id: cisco-ise-deployment-pan-mnt-psn
title: Cisco ISE-deployment: PAN-, MnT- en PSN-nodes en hun taken
category: cisco
subcategory: nac
description: Leer welke rollen de PAN, MnT en PSN in Cisco ISE hebben en hoe een standalone of gedistribueerde opstelling is opgebouwd.
kind: concept
platform: Cisco Identity Services Engine (ISE)
difficulty: gemiddeld
tech: [Cisco ISE, RADIUS, TACACS+, Network Access Control]
tags: [ise, pan, mnt, psn, deployment]
wp: [B1-K1-W3, P2-K1-W1]
status: general
source: Cisco Identity Services Engine | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Cisco ISE-omgeving bestaat uit een of meer nodes. Elke node heeft een of meer rollen, die in de documentatie persona's heten. Wie de rollen kent, weet waar beheer, logging en authenticatie plaatsvinden. Dit artikel beschrijft de drie kernrollen en de gangbare opstellingen.

## De drie kernrollen

| Rol | Afkorting | Taak |
| --- | --- | --- |
| Policy Administration Node | PAN | Centraal beheer: beleid, gebruikers, certificaten en configuratie. |
| Monitoring and Troubleshooting Node | MnT | Logging, rapportages en live logs van authenticaties. |
| Policy Service Node | PSN | Verwerkt de authenticaties via RADIUS (802.1X, MAB) en TACACS+. |

Door PSN's dicht bij de netwerkapparatuur te plaatsen, hoeft authenticatie niet over elke WAN-verbinding. Een PSN kan blijven authenticeren als de PAN tijdelijk niet bereikbaar is, zolang de gebruikte identiteitsbron bereikbaar is. Wijzigen van het beleid kan dan niet.

## Opstellingen

- **Standalone**: één node heeft alle drie de rollen. Geschikt voor testomgevingen en kleine installaties. Er is geen redundantie.
- **Klein redundant**: twee nodes die elk PAN, MnT en PSN draaien, als primair en secundair.
- **Gedistribueerd**: PAN en MnT staan op eigen of gecombineerde nodes, met daarnaast aparte PSN's. Meerdere PSN's zorgen voor belastingverdeling en uitwijk.

Rollen wijs je na de installatie toe onder **Administration > System > Deployment**. Plan latere wijzigingen zorgvuldig, omdat services daarbij kunnen herstarten.

## Veelgemaakte fouten

- **Standalone in productie**: bij uitval van de node stoppen zowel beheer als authenticatie.
- **Te weinig logcapaciteit op de MnT**: bij veel authenticaties loopt de opslag snel vol.
- **Geblokkeerde poorten**: RADIUS gebruikt UDP 1812 en 1813 (oudere apparatuur 1645 en 1646), TACACS+ gebruikt TCP 49. Voor Change of Authorization gaat verkeer van de PSN naar het netwerkapparaat, bij Cisco meestal op UDP 1700.
- **Secundair niet ingesteld op apparaten**: een extra PSN helpt alleen als de switch of WLC hem ook als server kent.

## Controle achteraf

Controleer op de node zelf welke services draaien:

```text safe
show application status ise
show version
```

Controleer daarna in het beheer dat alle verwachte nodes met hun rol zichtbaar zijn en dat een testauthenticatie op een PSN in de live logs verschijnt.

---
id: cisco-ise-gasttoegang-portalen
title: Gasttoegang met Cisco ISE: hotspot-, self-registration- en sponsorportalen
category: cisco
subcategory: nac
description: Kies het juiste gastportaal in Cisco ISE en begrijp hoe de centrale web-authenticatie met de WLC samenwerkt.
kind: concept
platform: Cisco ISE met Catalyst 9800 WLC
difficulty: gemiddeld
tech: [Cisco ISE, Guest Access, Web-authenticatie, Catalyst 9800]
tags: [gasttoegang, hotspot, sponsor, self registration, web-authenticatie]
wp: [B1-K3-W1, B1-K3-W2]
status: general
source: Cisco Identity Services Engine | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bezoekers hebben vaak tijdelijk internettoegang nodig, zonder vast account in het bedrijfsnetwerk. Cisco ISE biedt daarvoor gastportalen. De keuze voor een portaal bepaalt hoe de gast zich aanmeldt en wie de toegang goedkeurt. Dit artikel beschrijft de portaaltypen en hoe het draadloze netwerk gasten naar het portaal stuurt.

## Portaaltypen

| Portaal | Aanmelding | Goedkeuring |
| --- | --- | --- |
| Hotspot | Gast accepteert de gebruiksvoorwaarden, eventueel met een toegangscode. | Geen, toegang is direct. |
| Self-registration | Gast vult zelf gegevens in en krijgt een account. | Automatisch, of na goedkeuring door een sponsor als je dat instelt. |
| Sponsor | Een medewerker (sponsor) maakt vooraf het gastaccount aan in het sponsorportaal; de gast logt daarmee in. | De sponsor bepaalt hoe lang het account geldig is, binnen het beleid. |

Kies de eenvoudigste vorm die past bij het risico. Een horecagelegenheid werkt vaak met een hotspot. Een bedrijf met gevoelige gegevens kiest beter voor goedkeuring door een sponsor.

## Centrale web-authenticatie

Bij centrale web-authenticatie op een Catalyst 9800 verloopt het zo:

1. Het gast-WLAN gebruikt MAC-filtering via RADIUS richting ISE. In het policy profile staan AAA Override en RADIUS NAC aan, en de WLC accepteert Change of Authorization (CoA) van ISE.
2. ISE antwoordt met een redirect-URL en de naam van een redirect-ACL. Die naam moet exact overeenkomen met de ACL op de WLC.
3. In deze ACL betekent `deny` niet omleiden (DNS en verkeer van en naar ISE) en `permit` wel omleiden (HTTP en HTTPS).
4. Na aanmelding stuurt ISE een CoA, waarna de gast de uiteindelijke toegangsrechten krijgt.

De redirect-ACL is geen beveiligingsfilter voor intern verkeer. Dat regel je met een aparte ACL, VLAN of firewall.

Controleer op de WLC welke clients verbonden zijn, in welke status, en welke redirect is toegepast:

```cisco safe
show wlan summary
show wireless client summary
show wireless client mac-address <mac-adres> detail
```

## Veelgemaakte fouten

- **Redirect-ACL verkeerd om**: als DNS of ISE wordt omgeleid, ziet de gast het portaal niet.
- **Gasten kunnen bij het interne netwerk**: de regels na aanmelding moeten intern verkeer blokkeren.
- **Accounts zonder einddatum**: stel een geldigheidsduur in zodat gastaccounts niet blijven bestaan.

## Controle achteraf

Verbind een testapparaat met het gastnetwerk. Controleer dat het portaal verschijnt, dat aanmelden lukt en dat het apparaat daarna internet bereikt maar geen interne servers.

---
id: cisco-9800-high-availability-sso
title: Catalyst 9800 high availability SSO: twee controllers als actief/standby-paar
category: cisco
subcategory: wireless
description: Koppel twee Catalyst 9800-controllers als actief/standby-paar zodat access points en clients bij uitval verbonden blijven.
kind: procedure
platform: Cisco Catalyst 9800 (IOS XE)
difficulty: gevorderd
tech: [Catalyst 9800, IOS XE, High Availability, Wireless LAN Controller]
tags: [high availability, sso, redundantie, wlc, standby]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Cisco Catalyst 9800 Series Wireless Controllers | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een enkele WLC is een enkel storingspunt. Met high availability Stateful Switchover (SSO) koppel je twee controllers als actief/standby-paar. De standby synchroniseert de configuratie en de status van access points en clients. Bij uitval neemt hij het over: access points hoeven niet opnieuw te joinen en volledig verbonden clients blijven verbonden. Clients die nog bezig zijn met aanmelden, moeten opnieuw beginnen.

## Voorwaarden

- Beide controllers hebben hetzelfde model, dezelfde softwareversie en dezelfde installatiemodus.
- Er is een verbinding tussen de redundancy ports (RP), bij voorkeur rechtstreeks. Bij een 9800-CL is dit een virtuele netwerkkaart.
- Gebruik je RMI+RP (aanbevolen), dan krijgt elke controller een Redundancy Management Interface (RMI)-adres in hetzelfde subnet als de wireless management interface.
- Het beheer-VLAN is op beide switchaansluitingen beschikbaar.

## Stappen

1. Maak van beide controllers een back-up van de configuratie. De configuratie van de standby wordt overschreven door die van de actieve.
2. Sluit de redundancy ports aan.
3. Stel op beide controllers redundantie in via **Administration > Device > Redundancy**: SSO inschakelen, het type (RMI+RP) en de adressen.
4. Geef de beoogde actieve controller de hoogste chassisprioriteit.
5. Sla de configuratie op en herstart beide controllers.
6. Wacht tot de rollen zijn verkozen en de standby de status STANDBY HOT heeft.

```cisco safe
show chassis
show redundancy
show ap summary
```

> [!VERIFIEER]
> De schermen en CLI-opdrachten voor RP en RMI verschillen per IOS XE-versie en model. Volg de HA SSO-handleiding van je eigen versie.

## Veelgemaakte fouten

- **Ongelijke versies**: het paar komt dan niet correct tot stand.
- **RMI-adres in het verkeerde subnet**: de RMI hoort in het managementsubnet.
- **Geen back-up vooraf**: de configuratie van de standby gaat verloren.
- **Geen failovertest**: fouten komen dan pas bij een echte storing aan het licht.

## Controle achteraf

Controleer dat `show redundancy` een actieve controller en een standby in STANDBY HOT toont. Test daarna in een onderhoudsvenster de overname. Dit commando herstart de actieve controller:

```cisco change
redundancy force-switchover
```

Controleer dat de access points verbonden blijven, dat een testclient online blijft en dat de oude actieve controller als standby terugkomt.

---
id: cisco-9800-cl-virtuele-wlc
title: Catalyst 9800-CL: een virtuele wireless controller installeren
category: cisco
subcategory: wireless
description: Rol een Catalyst 9800-CL uit op een hypervisor of in de cloud en doe de eerste basisconfiguratie.
kind: procedure
platform: Cisco Catalyst 9800-CL (IOS XE)
difficulty: gemiddeld
tech: [Catalyst 9800-CL, IOS XE, Hypervisor, Wireless LAN Controller]
tags: [9800-cl, virtuele wlc, hypervisor, installatie, wireless]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Cisco Catalyst 9800-CL Cloud Wireless Controller | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De Catalyst 9800-CL is de virtuele variant van de 9800-controller. Je draait hem als virtuele machine op een hypervisor (zoals VMware ESXi, KVM of Hyper-V) of in een ondersteunde publieke cloud. Dit artikel beschrijft de voorbereiding, de installatie en de eerste controle.

## Voorbereiding

- Controleer in de officiële documentatie welke platforms en versies worden ondersteund.
- Kies de schaalgrootte (template) en reserveer de bijbehorende CPU, geheugen en schijfruimte.
- Plan het IP-adres en VLAN van de wireless management interface, plus de landcode voor de access points.
- Zorg dat de access points via UDP 5246 en 5247 (CAPWAP) bij de controller kunnen komen.

## Installatie

1. Implementeer het image dat bij je platform hoort (bijvoorbeeld de OVA op ESXi).
2. Koppel de virtuele netwerkkaarten aan de juiste netwerken. Voor een trunk met meerdere VLAN's moet de virtuele switch die VLAN's doorlaten.
3. Start de virtuele machine en open de console.
4. Doorloop de eerste setup: hostnaam, beheeraccount, IP-adres, wireless management interface en landcode.
5. Controleer dat er een certificaat (trustpoint) voor de management interface is. Zonder certificaat kunnen access points niet joinen.

```cisco safe
show version
show ip interface brief
show wireless management trustpoint
```

Ontbreekt het certificaat, dan kun je op de 9800-CL een zelfondertekend certificaat maken, nadat de wireless management interface is ingesteld:

```cisco change
wireless config vwlc-ssc key-size 2048 signature-algo sha256 password 0 <wachtwoord>
```

Sla daarna de configuratie op:

```cisco change
write memory
```

> [!VERIFIEER]
> Het installatieproces, de setupwizard en de certificaatopdracht verschillen per release. Gebruik de installatiehandleiding en release notes van jouw versie.

## Veelgemaakte fouten

- **Verkeerde netwerkkaart gekoppeld**: de controller is dan niet bereikbaar. Vergelijk de MAC-adressen van de virtuele NIC's met de interfaces in IOS XE.
- **Access points joinen niet**: controleer certificaat, landcode, routering en firewallregels.
- **Te weinig resources**: de controller start niet goed of is instabiel.
- **Wachtwoord niet vastgelegd**: bewaar het beheerwachtwoord in een wachtwoordkluis.

## Controle achteraf

Controleer dat de management interface het juiste IP-adres heeft en bereikbaar is vanaf je beheerwerkstation. Sluit een testaccess point aan en controleer met `show ap summary` dat het zich heeft aangemeld.

---
id: cisco-9800-radioactive-trace-client
title: Draadloze clientproblemen onderzoeken op de Catalyst 9800 met radioactive trace
category: cisco
subcategory: wireless
description: Verzamel gedetailleerde logging voor één client-MAC op de Catalyst 9800 en lees de verbindingsstappen in het logbestand.
kind: troubleshooting
platform: Cisco Catalyst 9800 (IOS XE)
difficulty: gevorderd
tech: [Catalyst 9800, IOS XE, Radioactive Trace, Wireless]
tags: [radioactive trace, client mac, debug, troubleshooting, wireless]
wp: [B1-K3-W2, P2-K2-W2]
status: general
source: Cisco Catalyst 9800 Series Wireless Controllers | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Als één client niet verbindt, is algemene logging vaak te druk om het probleem te vinden. Met radioactive trace verzamel je gedetailleerde logs voor één client-MAC-adres, terwijl de rest van de controller normaal blijft draaien. Dit artikel laat zien hoe je de trace start, het probleem reproduceert en het resultaat leest. In de webinterface vind je dezelfde functie onder **Troubleshooting > Radioactive Trace**.

## Stappen

Zoek het MAC-adres van de client op. In dit voorbeeld is dat `aaaa.bbbb.cccc`. Start de trace, hier voor 600 seconden:

```cisco change
debug wireless mac aaaa.bbbb.cccc monitor-time 600
```

Laat de client opnieuw verbinden of herhaal de handeling die fout gaat. Stop de trace daarna:

```cisco change
no debug wireless mac aaaa.bbbb.cccc
```

De controller schrijft een bestand op bootflash waarvan de naam begint met `ra_trace`. Zoek en bekijk het:

```cisco safe
dir bootflash: | include ra_trace
more bootflash:<bestandsnaam>
```

Zonder vooraf een trace te starten kun je ook de altijd actieve logging van een client opvragen. Die bevat minder detail:

```cisco safe
show logging profile wireless filter mac aaaa.bbbb.cccc to-file bootflash:client-log.txt
```

## Uitlezen

Zoek de laatste stap die lukt en de eerste stap die faalt. Die grens wijst meestal naar de oorzaak.

| Fase | Mogelijke oorzaak bij een fout |
| --- | --- |
| Associatie | Niet-ondersteunde beveiligingsmethode, verkeerde WLAN-instellingen of zwak signaal. |
| Authenticatie | Verkeerd wachtwoord, certificaatfout of onbereikbare RADIUS-server. |
| IP learn (DHCP) | Geen vrij adres in de scope, DHCP onbereikbaar of verkeerd VLAN. |

Een geslaagde verbinding eindigt in de status Run.

## Veelgemaakte fouten

- **Te korte monitortijd**: valt de reproductie na de tijdslimiet, dan ontbreekt ze in de trace. Verhoog `monitor-time` of herhaal de test.
- **Verkeerd MAC-adres**: veel clients gebruiken per netwerk een willekeurig MAC-adres. Neem het adres dat de client op dit SSID gebruikt.
- **Niet opruimen**: stop de trace als je klaar bent.

## Controle achteraf

Controleer dat het bestand regels van deze client bevat en bepaal in welke fase het misgaat. De logs kunnen gevoelige gegevens bevatten. Verwijder ze als je ze niet meer nodig hebt. Let op: dit wist het bestand, controleer dus eerst de naam.

```cisco change
delete bootflash:<bestandsnaam>
```

---
id: cisco-ap-modi-local-flexconnect-monitor
title: AP-modi op Cisco access points: local, FlexConnect, monitor en sniffer
category: cisco
subcategory: wireless
description: Begrijp wat elke AP-modus doet en wanneer je een access point als sniffer gebruikt om draadloos verkeer in Wireshark te bekijken.
kind: concept
platform: Cisco Catalyst access points met Catalyst 9800 WLC
difficulty: gemiddeld
tech: [Cisco Access Point, FlexConnect, Wireless, Wireshark]
tags: [ap-modus, local, flexconnect, monitor, sniffer]
wp: [B1-K1-W3, B1-K2-W1]
status: general
source: Cisco Catalyst Wireless Access Points | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Cisco access point kan in verschillende modi draaien. De modus bepaalt of clientverkeer via de controller loopt, lokaal wordt afgehandeld of dat het AP alleen luistert. Wie de modi kent, begrijpt waarom een AP geen clients bedient of waarom een storing zich per locatie anders gedraagt.

## Modi

| Modus | Werking | Gebruik |
| --- | --- | --- |
| Local | Het AP zendt de WLAN's uit en stuurt het clientverkeer via CAPWAP naar de controller. | Standaard op een locatie met een goede verbinding naar de controller. |
| FlexConnect | Het AP kan clientverkeer lokaal op het bekabelde netwerk afleveren en blijft bestaande clients bedienen als de controller wegvalt. | Filialen achter een WAN-verbinding. |
| Monitor | Het AP scant en bedient geen clients. | Detectie van rogue AP's en bewaking van de radio-omgeving. |
| Sniffer | Het AP vangt frames op een kanaal op en stuurt ze naar een analyse-pc. | Draadloze analyse met Wireshark. |

Bij het wisselen van modus kan het AP herstarten en verliezen clients hun verbinding. Plan dit buiten de spits. Op de Catalyst 9800 bepaal je local of FlexConnect met de site tag; monitor en sniffer stel je per AP in:

```cisco change
ap name <ap-naam> mode monitor
```

## Sniffer voor Wireshark

Zet het AP in sniffermodus en stel in de radio-instellingen het kanaal en het IP-adres van de analyse-pc in. Het AP stuurt de opgevangen frames in PEEKREMOTE-formaat via UDP, standaard naar poort 5555. Kies in Wireshark bij een van deze pakketten **Analyze > Decode As** en selecteer PEEKREMOTE. Laat de lokale firewall dit verkeer door.

## Veelgemaakte fouten

- **Modus gewijzigd zonder plan**: een AP in monitor- of sniffermodus biedt geen clientdienst meer.
- **Verkeerd kanaal**: een sniffer op kanaal 36 ziet geen verkeer op kanaal 6.
- **Verkeerde verwachting van FlexConnect**: bij local switching moeten de client-VLAN's en filters op de locatie zelf kloppen.
- **Vergeten terug te zetten**: zet het AP na de analyse terug in de oorspronkelijke modus.

## Controle achteraf

Controleer de huidige modus van het AP in de uitvoer bij AP Mode:

```cisco safe
show ap name <ap-naam> config general
```

Controleer bij een sniffer in Wireshark of er 802.11-frames binnenkomen van het gewenste kanaal.

---
id: cisco-mesh-ap-rap-map-bridge
title: Cisco mesh-access points: RAP, MAP en draadloze point-to-point-bridges
category: cisco
subcategory: wireless
description: Sluit access points zonder kabel aan via een mesh en koppel gebouwen draadloos met een point-to-point-bridge.
kind: concept
platform: Cisco Catalyst access points met mesh-functionaliteit
difficulty: gevorderd
tech: [Cisco Mesh, Access Point, Wireless, Bridge]
tags: [mesh, rap, map, bridge, backhaul]
wp: [B1-K1-W2, B1-K2-W2]
status: general
source: Cisco Catalyst Wireless Access Points | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Soms kun je niet elk access point van een netwerkkabel voorzien. Met mesh verbind je access points draadloos met elkaar. Een point-to-point-bridge verbindt zo twee gebouwen zonder kabel ertussen. Dit artikel legt de rollen uit en wat je moet weten voordat je zo'n verbinding ontwerpt.

## Rollen in een mesh

- **RAP (Root Access Point)**: het access point met een bekabelde verbinding naar het netwerk. Het is de wortel van de mesh.
- **MAP (Mesh Access Point)**: een access point zonder netwerkkabel. Het verbindt zich draadloos met de RAP of met een andere MAP.

De draadloze verbinding tussen de access points heet de backhaul, meestal op 5 GHz. Bedient dezelfde radio ook clients, dan delen ze de capaciteit. Houd daarom het aantal hops klein.

## Aandachtspunten op de Catalyst 9800

- Mesh-AP's draaien in de modus Bridge of Flex+Bridge.
- De controller moet het MAC-adres van elk mesh-AP kennen (device authentication) voordat het mag joinen.
- AP's die samen een mesh vormen, krijgen via het mesh profile dezelfde bridge group name.

## Point-to-point-bridge

Een bridge bestaat uit een RAP en een MAP die twee bekabelde netwerken verbinden. Gebruik gerichte antennes en houd rekening met zichtlijn, Fresnelzone, afstand en obstakels. Sta op de Ethernetpoort van de MAP bridging toe en stel zo nodig de VLAN's in.

## Ontwerpregels

- Buiten mag in Europa niet elk 5 GHz-kanaal worden gebruikt. Stel de juiste landcode in.
- Houd rekening met DFS: bij radardetectie moet het AP van kanaal wisselen, wat de verbinding onderbreekt.
- Houd marge in het signaalniveau aan voor weersinvloeden en begroeiing.
- Test de backhaul voordat gebruikers erop vertrouwen.

## Veelgemaakte fouten

- **Te veel hops**: elke extra stap verlaagt de doorvoer en verhoogt de vertraging.
- **Geen vrije zichtlijn**: een obstakel in het pad geeft een wisselende verbinding.
- **MAC-adres niet geregistreerd**: het AP mag dan niet joinen.
- **Antennes niet uitgericht**: de link werkt dan slecht of niet.

> [!VERIFIEER]
> De ondersteuning voor mesh en bridge verschilt per AP-model en controllerversie. Controleer de compatibiliteitsmatrix en mesh-handleiding voordat je een ontwerp maakt.

## Controle achteraf

Controleer dat de MAP via de RAP bij de controller is aangemeld en dat de backhaul stabiel is. Meet de doorvoer tussen de gebouwen en controleer dat de verbinding na een herstart vanzelf terugkeert.

---
id: cisco-wlc-rogue-detectie
title: Rogue access points detecteren en classificeren met de Cisco WLC
category: cisco
subcategory: wireless
description: Laat de Cisco WLC onbekende access points opsporen en classificeren, en kies daarna een passende maatregel.
kind: procedure
platform: Cisco Catalyst 9800 WLC (IOS XE)
difficulty: gevorderd
tech: [Catalyst 9800, IOS XE, Rogue Detectie, Wireless]
tags: [rogue ap, classificatie, wps, beveiliging, wlc]
wp: [B1-K3-W1, P2-K1-W1]
status: general
source: Cisco Catalyst 9800 Series Wireless Controllers | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een rogue access point is een AP dat niet door je eigen controllers wordt beheerd maar wel door je access points wordt gehoord. Dat kan een onschuldig buurnetwerk zijn, maar ook een ongeautoriseerd AP op je bedrijfsnetwerk of een AP dat je SSID nabootst. Dit artikel beschrijft hoe je de detectie controleert en de classificaties leest.

## Classificatie

| Classificatie | Betekenis |
| --- | --- |
| Friendly | Een AP dat je als bekend en toegestaan hebt gemarkeerd. |
| Malicious | Een AP dat als bedreiging is aangemerkt, handmatig of door een regel. |
| Unclassified | Nog niet beoordeeld of niet passend bij een regel. |

Classificatieregels stel je in onder **Configuration > Security > Wireless Protection Policies**. Een regel kan bijvoorbeeld kijken naar de SSID, de signaalsterkte of het aantal clients. Test regels voorzichtig, anders worden buurnetwerken als Malicious aangemerkt.

## Controle op de WLC

Bekijk de gedetecteerde AP's en hun classificatie:

```cisco safe
show wireless wps rogue ap summary
show wireless wps rogue ap detailed <mac-adres>
```

Vervang `<mac-adres>` door het MAC-adres van het verdachte AP uit de samenvatting. De details tonen onder meer welke eigen access points het horen en met welke signaalsterkte.

## Maatregelen

- **Onderzoeken**: zoek de fysieke locatie en kijk of het AP op het bedrijfsnetwerk hangt. Zoek in de MAC-adrestabellen van de switches; het bekabelde MAC-adres kan iets afwijken van het draadloze.
- **Verwijderen**: koppel een ongeautoriseerd AP los of sluit de switchpoort.
- **Containment**: eigen access points sturen deauthenticatieberichten om clients bij het rogue AP weg te houden. Het AP zelf gaat niet uit. Bij een AP van een ander kan dit verboden zijn. Gebruik het alleen met toestemming en na juridische afweging.

## Veelgemaakte fouten

- **Alles als Malicious markeren**: dit leidt tot onnodig onderzoek en de meldingen worden niet meer serieus genomen.
- **Containment zonder toestemming**: dit stoort netwerken van anderen en is niet overal toegestaan.
- **Switchpoort niet controleren**: een rogue AP op een bekabelde poort is ook een probleem van het vaste netwerk, bijvoorbeeld doordat 802.1X ontbreekt.

## Controle achteraf

Controleer na de maatregel dat het AP niet meer verschijnt (oude vermeldingen verdwijnen pas na een time-out) of de juiste classificatie heeft. Noteer de datum, het MAC-adres en de beslissing in je logboek.
