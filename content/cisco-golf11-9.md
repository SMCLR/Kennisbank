---
id: cisco-pppoe-dialer-interface
title: PPPoE-client op een Cisco-router configureren met een dialer-interface
category: cisco
subcategory: vpn en wan
description: Configureer een Cisco-router als PPPoE-client met een dialer-interface, inclusief CHAP- of PAP-authenticatie, NAT en MSS-aanpassing.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, PPPoE, NAT]
tags: [pppoe, dialer, chap, nat, wan]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert een Cisco-router zo inrichten dat hij via een PPPoE-verbinding op internet komt. De fysieke WAN-interface krijgt geen IP-adres. Het adres van de provider komt op een dialer-interface, die ook de inloggegevens bevat en het NAT-verkeer naar buiten afhandelt.

## Opbouw van de verbinding

| Onderdeel | Rol |
| :--- | :--- |
| Fysieke WAN-interface | Draagt het PPPoE-verkeer, zonder IP-adres |
| Dialer1 | Krijgt het IP-adres van de provider en beheert de PPP-sessie |
| CHAP of PAP | Meldt de router aan bij de provider; PAP stuurt het wachtwoord leesbaar mee, CHAP stuurt alleen een hash |
| NAT outside op Dialer1 | Vertaalt intern verkeer naar het adres van de provider |

## Configuratie

```cisco change
configure terminal
interface GigabitEthernet0/0
 no ip address
 pppoe-client dial-pool-number 1
 no shutdown
!
interface Dialer1
 ip address negotiated
 ip mtu 1492
 ip tcp adjust-mss 1452
 encapsulation ppp
 dialer pool 1
 ppp chap hostname <gebruikersnaam>
 ppp chap password 0 <wachtwoord>
 ppp pap sent-username <gebruikersnaam> password 0 <wachtwoord>
 ip nat outside
 no shutdown
!
interface GigabitEthernet0/1
 ip address 192.168.1.1 255.255.255.0
 ip nat inside
 no shutdown
!
ip access-list standard NAT-LAN
 permit 192.168.1.0 0.0.0.255
ip nat inside source list NAT-LAN interface Dialer1 overload
ip route 0.0.0.0 0.0.0.0 Dialer1
end
```

De MSS van 1452 is de MTU van 1492 minus de 40 bytes aan IP- en TCP-koppen. Zo passen TCP-segmenten na de PPPoE-inkapseling in het pakket.

## Veelvoorkomende fouten

- **IP-adres op de fysieke interface:** Bij PPPoE hoort het adres op de dialer-interface. Haal een oud adres van de WAN-poort met `no ip address`.
- **Geen `ip nat outside` op Dialer1:** Er wordt dan niets vertaald en de provider krijgt verkeer met privé-adressen, dat niet terugkomt.
- **MTU zonder MSS-aanpassing:** Pagina's laden half of hangen, omdat grote pakketten niet door de PPPoE-verbinding passen.
- **Wachtwoord leesbaar in de configuratie:** De `0` betekent dat je het wachtwoord als leesbare tekst invoert. `service password-encryption` maakt er alleen een eenvoudig terug te rekenen type 7-waarde van. Beveilig daarom de configuratie en de back-ups.

## Controle achteraf

```cisco safe
show pppoe session
show ip interface brief Dialer1
show ip nat translations
ping 8.8.8.8 source Dialer1
```

Controleer of de sessie aanwezig is en of Dialer1 een IP-adres van de provider heeft. Alleen up/up zegt weinig, want een dialer-interface kan up lijken zonder sessie. Start daarna verkeer vanaf een pc in het LAN en kijk met `show ip nat translations` of er vertalingen verschijnen. Een ping vanaf de router zelf test NAT niet.

---
id: cisco-networking-academy-netacad
title: Cisco Networking Academy: cursussen, zelfstudie en leerpaden
category: cisco
subcategory: leren en lab
description: Geeft een overzicht van het opleidingsaanbod van Cisco Networking Academy en hoe studenten en docenten het gebruiken.
kind: reference
platform: Cisco Networking Academy
difficulty: beginner
tech: [Cisco Networking Academy, CCNA, Packet Tracer]
tags: [netacad, ccna, cursussen, docenten, leerpad]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Cisco Networking Academy | https://www.netacad.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je krijgt een overzicht van wat Cisco Networking Academy (NetAcad) biedt en hoe je het platform gebruikt als student, docent of zelfstudiekandidaat. Het aanbod verandert regelmatig. Controleer daarom altijd de actuele cursuslijst op de officiële site.

## Wat NetAcad biedt

NetAcad is het onderwijsprogramma van Cisco. Het bestaat uit meerdere soorten cursussen:

| Type | Voor wie | Kenmerk |
| :--- | :--- | :--- |
| Cursussen met een CCNA-track | Studenten die een netwerkopleiding volgen | Gestructureerde modules met labs en toetsen |
| Zelfstudiecursussen | Iedereen die zelfstandig wil leren | Zonder docent, in eigen tempo; veel ervan zijn gratis |
| Specialistische cursussen | Professionals die een specifiek onderwerp willen verdiepen | Korter en gericht op één technologie |

Het zelfstudieaanbod heette eerder Skills for All en is nu onderdeel van netacad.com. De onderwerpen en de beschikbaarheid per land verschillen. Een instelling of docent kan een eigen omgeving aanbieden waarin studenten de cursussen volgen.

## Gebruik in de praktijk

1. **Account aanmaken:** Studenten maken een persoonlijk account aan en koppelen dat aan de cursus die de docent of instelling heeft aangewezen.
2. **Leerpad volgen:** Modules bestaan uit tekst, video's, quizzen en oefeningen. Maak de quizzen voordat je de toets maakt.
3. **Labs uitvoeren:** Veel modules verwijzen naar Packet Tracer-oefeningen. Die oefeningen bereiden je voor op het werk met echte apparatuur.
4. **Voortgang bijhouden:** Je ziet zelf welke onderdelen je hebt afgerond; docenten volgen de resultaten van hun klas in de cursusomgeving.

## Veelvoorkomende fouten

- **Verkeerde cursus gekozen:** Een CCNA-track is niet hetzelfde als een losse zelfstudiecursus. Lees de voorwaarden en het niveau voordat je begint.
- **Geen actueel materiaal:** Oude PDF's of blogs kunnen andere cursusversies en apparatuur beschrijven. Gebruik de cursusomgeving als primaire bron.
- **Labs overslaan:** Wie alleen leest en niet oefent, mist de praktijkvaardigheid die de certificeringen toetsen.

## Controle achteraf

Controleer of je toegang hebt tot de cursus die je volgt, of de modules in je voortgangsoverzicht staan en of de labs bij de module horen. Bevestig bij een docent welke versie van het curriculum voor jouw groep geldt.

---
id: cisco-documentatie-configuration-guides
title: Cisco-documentatie vinden: configuration guides, command references en Feature Navigator
category: cisco
subcategory: leren en lab
description: Legt uit waar je officiële Cisco-documentatie vindt en hoe je de juiste handleiding kiest op basis van platform en softwareversie.
kind: reference
platform: Cisco IOS / IOS XE
difficulty: beginner
tech: [Cisco IOS, Cisco IOS XE, Feature Navigator]
tags: [documentatie, configuration guide, command reference, feature navigator, softwareversie]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Cisco IOS / IOS XE Documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert welke Cisco-documentatie er bestaat, welk type je nodig hebt en hoe je de handleiding vindt die bij jouw apparaat en softwareversie past. Een handleiding van een andere versie kan commando's bevatten die op jouw router of switch niet bestaan of anders werken.

## Eerst het platform en de versie bepalen

Begin altijd op het apparaat zelf. Het resultaat van het volgende commando bepaalt welke documentatie je nodig hebt:

```cisco safe
show version
```

```text output
Cisco IOS XE Software, Version <versie>
cisco <modelnaam> (...) processor
```

Noteer het modelnummer en de softwareversie. Met die twee gegevens zoek je de juiste handleiding.

## Soorten documentatie

| Type | Inhoud | Wanneer gebruiken |
| :--- | :--- | :--- |
| Configuration guide | Uitleg per functie, met voorbeelden en stappen | Een functie leren inrichten |
| Command reference | Syntaxis en opties van elk commando | Een exacte optie opzoeken |
| Release notes | Wijzigingen, bekende beperkingen en verwijderde functies | Voor een upgrade of bij een storing |
| Feature Navigator | Welke functies een softwareversie of image ondersteunt | Controleren of een functie beschikbaar is |

## Stappen om de juiste handleiding te vinden

1. Zoek op de exacte modelnaam, bijvoorbeeld de productserie van de switch of router.
2. Kies de documentatie van de release die op het apparaat draait. Een andere release-train kan afwijken.
3. Open de configuration guide voor de functie en de command reference voor de exacte syntaxis.
4. Controleer met Feature Navigator of de functie op jouw image beschikbaar is. Een functie kan in één licentieniveau wel en in een ander niet voorkomen.

## Veelvoorkomende fouten

- **Verkeerd platform:** Een handleiding voor een ander platform, of voor klassieke IOS terwijl je IOS XE draait, kan andere commando's bevatten.
- **Alleen de config guide lezen:** De configuration guide toont de hoofdlijn. De command reference bevat de volledige optielijst.
- **Versie niet controleren:** Een commando dat in een nieuwere versie bestaat, werkt in een oudere versie vaak niet.

## Controle achteraf

Controleer of het modelnummer en de versie in je notitie overeenkomen met de uitvoer van `show version`. Test het commando dat je uit de documentatie hebt gehaald eerst in een lab voordat je het op productie uitvoert.

---
id: cisco-bug-search-tool-release-notes
title: Cisco Bug Search Tool en release notes gebruiken bij storingen en upgrades
category: cisco
subcategory: troubleshooting
description: Laat zien hoe je bekende softwarefouten opzoekt en release notes leest voordat je een nieuwe versie kiest.
kind: troubleshooting
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Bug Search Tool, Release notes]
tags: [bug search, release notes, upgrade, softwarefout, storing]
wp: [B1-K3-W1, P2-K2-W1]
status: general
source: Cisco Bug Search Tool en release notes | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert bekende softwarefouten opzoeken bij een storing en release notes lezen voordat je een nieuwe softwareversie kiest. Zo voorkom je dat je lang zoekt naar een fout die in een nieuwere versie al is verholpen, of dat je een upgrade uitvoert die een bekende beperking introduceert.

## Gegevens verzamelen

Bij een storing heb je de exacte versie en het modelnummer nodig:

```cisco safe
show version | include Version|image|uptime
```

```text output
Cisco IOS XE Software, Version <versie>
<hostnaam> uptime is <tijd>
System image file is "<bestandsnaam>"
```

Noteer ook het symptoom, het tijdstip en de relevante logregels. Zonder deze gegevens is het zoeken naar een bug een gok.

## Bugs zoeken

Gebruik de Bug Search Tool van Cisco (hiervoor heb je een Cisco.com-account nodig) en zoek op:

- het productmodel of de productserie
- de softwareversie die op het apparaat draait
- een korte beschrijving van het symptoom, bijvoorbeeld "reload na BGP-update"

Filter op de ernst (severity), waarbij 1 het zwaarst is. Raakt een bug van ernst 1 of 2 jouw omgeving, pak die dan met voorrang op. Lees de beschrijving en de workaround en bekijk de lijst met getroffen versies (Known Affected Releases). Die lijst is niet altijd volledig.

## Release notes lezen

Lees de release notes van de doelversie voordat je upgradet. Let op drie onderdelen:

| Onderdeel | Waarom belangrijk |
| :--- | :--- |
| Resolved caveats | Fouten die in de nieuwe versie zijn opgelost |
| Open caveats | Bekende fouten die nog open staan |
| Upgrade-pad en vereisten | Minimale versie, geheugen en eventuele tussenstappen |

## Veelvoorkomende fouten

- **Alleen zoeken op foutmelding:** Zoek ook op productversie en symptoom. Een tekst kan bij meerdere bugs horen.
- **Release notes overslaan:** Een nieuwe versie kan een functie verwijderen die je gebruikt.
- **Direct naar de nieuwste versie:** Gebruik de aanbevolen versie of de versie met de minste open problemen voor jouw platform.

## Controle achteraf

Controleer na de upgrade met `show version` of de doelversie actief is en of het symptoom verdwenen is. Noteer het bug-ID en de versie in je wijzigingslog, zodat de volgende beheerder weet waarom je deze versie hebt gekozen.

---
id: cisco-config-merge-copy-running
title: Configuratie kopiëren naar running-config: samenvoegen in plaats van vervangen
category: cisco
subcategory: basis CLI
description: Legt uit waarom een configuratie naar de running-config kopiëren samenvoegt in plaats van vervangt en hoe je met de verrassingen omgaat.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Running-config, Configuratiebeheer]
tags: [running-config, startup-config, copy, configure replace, rollback]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: Cisco IOS / IOS XE Configuration Fundamentals | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert waarom een configuratie terugzetten of plakken de running-config samenvoegt. Regels die niet in het bestand staan, blijven dan gewoon actief. Je leert ook hoe je een configuratie volledig vervangt, zonder dat er oude instellingen overblijven.

## Samenvoegen versus vervangen

| Methode | Gedrag |
| :--- | :--- |
| Plakken in `configure terminal` | Voegt regels toe of overschrijft ze per regel. Regels die niet in het geplakte blok staan, blijven bestaan. |
| `copy <bron> running-config` | Voegt het bestand samen met de huidige running-config. |
| `configure replace <bestand>` | Vervangt de running-config door de inhoud van het bestand. |

## Waarom het misgaat

Stel dat de running-config een extra ACL-regel heeft die niet in de back-up staat. Na een `copy` blijft die regel bestaan. Hetzelfde geldt voor extra statische routes en interface-instellingen. Ook een interface die nu op `shutdown` staat, kan uit blijven: de regel `no shutdown` staat meestal niet in een opgeslagen configuratie. Het resultaat is een mengvorm die niemand bewust heeft gemaakt.

## Stappen voor een veilige terugzet

1. Maak eerst een back-up van de huidige configuratie:

```cisco safe
copy running-config flash:voor-wijziging.cfg
```

2. Vergelijk de huidige configuratie met het bestand dat je wilt terugzetten, hier `flash:basis.cfg`. Dit commando wijzigt niets:

```cisco safe
show archive config differences system:running-config flash:basis.cfg
```

Regels met `-` staan alleen in de running-config en verdwijnen bij vervangen. Regels met `+` staan alleen in het bestand en komen erbij. Het bestand moet een volledige configuratie zijn, geen los fragment.

3. Zet een vangnet klaar. De optie `time` vereist dat het configuratiearchief is ingesteld:

```cisco change
configure terminal
archive
 path flash:archief
end
```

4. Vervang de configuratie met een terugdraaitimer van 5 minuten, bij voorkeur met een consoleverbinding:

```cisco danger
! WAARSCHUWING: vervangt de volledige running-config en kan je verbinding verbreken.
! Controleer eerst de verschillen.
configure replace flash:basis.cfg time 5
```

5. Werkt alles, bevestig dan binnen 5 minuten. Zonder bevestiging draait het apparaat de vervanging terug.

```cisco change
configure confirm
```

Let op: de optie `list` van `configure replace` is geen proefdraai. Die toont de commando's terwijl ze worden uitgevoerd.

## Veelvoorkomende fouten

- **Gewoon plakken zonder controle:** Een plak-actie is een samenvoeging. Controleer altijd wat er verandert.
- **Geen back-up:** Zonder back-up kun je de vorige situatie niet terugzetten.
- **Opslaan vergeten:** Na een geslaagde wijziging sla je de running-config op met `write memory`. Anders verdwijnt de wijziging na een reload.

## Controle achteraf

Controleer met `show running-config` of de regels staan zoals verwacht en of er geen oude ACL-regels of routes overblijven. Sla daarna op met `write memory` en bekijk met `show startup-config` of het opslaan is gelukt.

---
id: cisco-terminal-server-reverse-telnet
title: Cisco-router als consoleserver: async-lijnen en reverse telnet
category: cisco
subcategory: beheer en hardware
description: Beschrijft hoe je met een terminal server meerdere apparaten via hun consolepoort op afstand beheert met reverse telnet.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, Async-lijnen, Reverse Telnet]
tags: [consoleserver, reverse telnet, async, lijnen, beheer]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Cisco IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert een Cisco-router met asynchrone lijnen in te richten als consoleserver. Met reverse telnet bereik je via het netwerk de consolepoort van andere apparaten, zoals switches en firewalls, ook als die apparaten geen eigen beheeradres hebben.

## Werking

Elke fysieke lijn van de terminal server verbind je met de consolepoort van één apparaat. Een gebruiker maakt via het netwerk een Telnet-verbinding naar een poort van de terminal server. Die poort stuurt de sessie door naar de consolepoort van het gekoppelde apparaat.

## Configuratie

De lijnnummers hangen af van de router en de async-module. Zoek ze eerst op met `show line`. In dit voorbeeld zijn het de lijnen 1 tot en met 16, en alleen het beheernetwerk 192.168.100.0/24 mag verbinden.

```cisco change
configure terminal
ip access-list standard BEHEER
 permit 192.168.100.0 0.0.0.255
line 1 16
 no exec
 transport input telnet
 access-class BEHEER in
 speed 9600
 stopbits 1
 flowcontrol none
end
```

De Telnet-poort is 2000 plus het lijnnummer: lijn 1 is poort 2001. Op platforms met een andere lijnnummering, zoals 0/1/0, lees je het nummer af in `show line`.

## Verbinden vanaf een beheerstation

```powershell
telnet 192.168.1.10 2001
```

Vervang `192.168.1.10` door het adres van de terminal server. Met poort 2002 kom je op lijn 2 uit, enzovoort.

## Veelvoorkomende fouten

- **`no exec` vergeten:** De router start dan zelf een EXEC-sessie op de lijn. Uitvoer van het aangesloten apparaat houdt de lijn bezet en je verbinding wordt geweigerd.
- **Lijn nog bezet:** Een oude sessie blokkeert de poort. Maak de lijn vrij met `clear line <nummer>`.
- **Snelheid of flowcontrol verschillen:** De snelheid van de lijn moet gelijk zijn aan die van de consolepoort van het doelapparaat.
- **Reverse telnet over het internet:** Telnet verstuurt gegevens zonder versleuteling. Gebruik dit alleen in een beveiligd beheernetwerk en beperk de toegang met een ACL.

## Controle achteraf

```cisco safe
show line
show users
```

Controleer of je op elke poort het juiste apparaat krijgt. Log daarna eerst uit op dat apparaat, want de consolesessie blijft anders open. Verbreek vervolgens de Telnet-verbinding (in de Windows-client met `Ctrl+]` en `quit`) en controleer met `show users` of de lijn vrij is.

---
id: cisco-ip-forward-protocol-wake-on-lan
title: ip helper-address voor andere UDP-diensten: forward-protocol en Wake-on-LAN
category: cisco
subcategory: services
description: Laat zien hoe je naast DHCP ook andere broadcasts zoals Wake-on-LAN over VLAN's heen doorstuurt met ip forward-protocol.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, DHCP Relay, UDP]
tags: [ip helper-address, forward-protocol, wake-on-lan, udp broadcast, vlan]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert naast DHCP ook andere UDP-broadcasts over VLAN-grenzen heen laten doorsturen. Het bekendste voorbeeld is een Wake-on-LAN-magic-packet, dat een apparaat in een ander VLAN wakker maakt.

## Waarom het standaard niet werkt

Een router stuurt broadcasts niet door naar andere VLAN's. Met `ip helper-address` stuurt hij bepaalde UDP-poorten wel door, maar niet alle poorten. De standaardlijst bevat onder andere DHCP (67 en 68), TFTP (69), DNS (53), TACACS (49) en NetBIOS (137 en 138). Wake-on-LAN gebruikt meestal UDP 7 of UDP 9. Die poorten moet je toevoegen.

## Configuratie

```cisco change
configure terminal
ip forward-protocol udp 9
access-list 110 permit udp 192.168.20.0 0.0.0.255 any eq 9
interface Vlan20
 ip helper-address 192.168.10.255
interface Vlan10
 ip directed-broadcast 110
end
```

Het adres `192.168.10.255` is het gerichte broadcastadres van het doelsubnet, VLAN 10. Het helper-adres staat op de interface waar de broadcast binnenkomt, hier VLAN 20. Op VLAN 10 sta je gerichte broadcasts toe, want dat staat standaard uit. De ACL beperkt dit tot WoL-pakketten uit VLAN 20, zodat de interface niet misbruikt kan worden voor broadcast-aanvallen.

Let op: `ip forward-protocol` werkt globaal voor alle helper-adressen op de router. Het nieuwe helper-adres ontvangt ook de standaardpoorten, zoals NetBIOS. Bestaande helper-adressen voor DHCP laat je staan.

## Veelvoorkomende fouten

- **Verkeerde interface:** Het helper-adres moet op de interface van het verzendende VLAN staan, niet op het doel-VLAN.
- **Alleen het unicast-adres van het apparaat gebruiken:** Het magic-packet is een broadcast. Gebruik het gerichte broadcastadres van het doel-subnet.
- **Directed broadcast uitgeschakeld:** Zonder `ip directed-broadcast` op de uitgaande interface bereikt het pakket de hosts niet.
- **Poort 9 niet toegevoegd:** Zonder `ip forward-protocol udp 9` wordt het pakket niet doorgestuurd.

## Controle achteraf

```cisco safe
show running-config | include forward-protocol
show ip interface Vlan20 | include Helper
show ip interface Vlan10 | include Directed
```

Controleer of de poort in de uitvoer staat, of het helper-adres op VLAN 20 staat en of directed broadcast op VLAN 10 aan staat. Test daarna met een WoL-tool vanuit VLAN 20, met bestemming 255.255.255.255 en UDP-poort 9. Wordt het apparaat niet wakker, controleer dan ook of Wake-on-LAN in de BIOS/UEFI en op de netwerkkaart aan staat.

---
id: cisco-l3-etherchannel-routed
title: Layer 3-EtherChannel op Cisco: een routed port-channel configureren
category: cisco
subcategory: switching
description: Toont hoe je een gebundelde link met een IP-adres tussen twee layer 3-switches inricht en controleert.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, EtherChannel, LACP, Layer 3-switching]
tags: [etherchannel, port-channel, lacp, routed port, layer 3]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco Catalyst IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert twee fysieke links tussen twee layer 3-switches bundelen tot één routed port-channel met een eigen IP-adres. Die link werkt dan als één routed verbinding, zonder VLAN's en zonder spanning tree op de bundel.

## Voorwaarden

- Beide switches ondersteunen layer 3-routing en je hebt `ip routing` nodig.
- De fysieke poorten zijn op beide kanten gelijk qua snelheid en duplex.
- Aan beide kanten gebruik je dezelfde bundelmodus. Bij LACP staat minimaal één kant op `active`; de andere kant staat op `active` of `passive`.

## Configuratie op SW-DIST-01

```cisco change
configure terminal
ip routing
interface range GigabitEthernet1/0/23 - 24
 description Routed uplink naar SW-DIST-02
 no switchport
 channel-group 1 mode active
 no shutdown
!
interface Port-channel1
 description Routed link naar SW-DIST-02
 no switchport
 ip address 10.10.10.1 255.255.255.252
 no shutdown
end
```

Op SW-DIST-02 zet je hetzelfde met het adres `10.10.10.2/30`. Zorg dat de fysieke poorten `no switchport` krijgen voordat je ze aan het kanaal koppelt. Het IP-adres komt op de port-channel en nooit op de fysieke poorten.

## Veelvoorkomende fouten

- **`no switchport` vergeten op de fysieke poorten:** De poorten blijven layer 2 en het kanaal wordt niet routed.
- **IP-adres op de fysieke poort:** Dat geeft conflicten met de channel-group. Plaats het adres alleen op de port-channel.
- **Verschillende bundelmodi:** Met `active` aan de ene kant en `on` aan de andere kant komt het kanaal niet goed op.

## Controle achteraf

```cisco safe
show etherchannel summary
show interfaces port-channel 1
show ip interface brief | include Port-channel
ping 10.10.10.2
```

In de uitvoer van `show etherchannel summary` betekent de vlag `RU` dat de port-channel als layer 3-kanaal in gebruik is. De fysieke poorten moeten de vlag `P` tonen, wat betekent dat ze in het kanaal zitten. Controleer ook of de ping naar het andere uiteinde slaagt.

---
id: cisco-svi-autostate-down
title: SVI blijft down op een Cisco-switch: autostate en de voorwaarden voor up/up
category: cisco
subcategory: troubleshooting
description: Legt uit waarom een VLAN-interface down blijft en welke VLAN- en poortvoorwaarden je moet controleren voordat de SVI up/up wordt.
kind: troubleshooting
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, SVI, VLAN, Switching]
tags: [svi, autostate, vlan, interface vlan, up/down]
wp: [B1-K3-W1, B1-K3-W2]
status: general
source: Cisco Catalyst IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert waarom een SVI (interface VLAN) op een Cisco-switch de status down blijft houden en hoe je de oorzaak vindt. Dat een SVI up is, betekent nog niet dat het hele VLAN werkt. Is hij down, dan ontbreekt er meestal een voorwaarde in het VLAN of op de poorten.

## Voorwaarden voor up/up

| Voorwaarde | Controle |
| :--- | :--- |
| Het VLAN bestaat en is actief in de VLAN-database | `show vlan brief` |
| Minimaal één accesspoort of trunk met dit VLAN is up | `show interfaces status`, `show interfaces trunk` |
| Spanning tree staat op die poort in forwarding | `show spanning-tree vlan 10` |
| De SVI zelf is niet administratief uitgeschakeld | `show running-config interface Vlan10` |

Autostate is standaard actief. De SVI volgt dan de status van de poorten in het VLAN. Heeft het VLAN geen enkele actieve poort, dan blijft de SVI down, ook als je het IP-adres goed hebt ingesteld.

## Oplossen

```cisco safe
show vlan brief
show interfaces status
show interfaces trunk
show ip interface brief | include Vlan
```

Als het VLAN ontbreekt, maak het aan en geef het een naam:

```cisco change
configure terminal
vlan 10
 name Gebruikers
interface GigabitEthernet1/0/5
 switchport mode access
 switchport access vlan 10
 no shutdown
interface Vlan10
 no shutdown
end
```

Op platforms die het ondersteunen, blijft een SVI met `no autostate` up zonder actieve poorten, zolang het VLAN bestaat. Gebruik dit bewust: zo'n gateway lijkt up, maar bereikt geen apparaten als het VLAN leeg is.

## Veelvoorkomende fouten

- **VLAN niet in de database:** De SVI bestaat, maar het VLAN ontbreekt. De SVI blijft down.
- **Trunk draagt het VLAN niet:** De poort is up, maar het VLAN staat niet in de toegestane lijst. Voeg het toe met `switchport trunk allowed vlan add 10`. Zonder `add` overschrijf je de hele lijst.
- **SVI shutdown:** Een `shutdown` op `interface Vlan10` houdt de interface down, ongeacht de poorten.

## Controle achteraf

Controleer met `show ip interface brief` of de SVI de status up/up heeft. Test daarna het bereik vanaf een host in het VLAN, bijvoorbeeld met een ping naar het gateway-adres.

---
id: cisco-catalyst-licentieniveaus-essentials-advantage
title: Cisco Catalyst-licentieniveaus: Network Essentials, Network Advantage en DNA-add-ons
category: cisco
subcategory: beheer en hardware
description: Beschrijft welke functies bij welk licentieniveau horen en hoe je het actieve niveau controleert of wijzigt.
kind: concept
platform: Cisco Catalyst IOS XE
difficulty: beginner
tech: [Cisco IOS XE, Cisco Catalyst, Smart Licensing, Cisco DNA]
tags: [licentie, network essentials, network advantage, dna, smart licensing]
wp: [B1-K1-W2, P2-K1-W1]
status: general
source: Cisco Catalyst 9000 Series documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert welke licentieniveaus Cisco Catalyst-switches kennen, welke functies daarbij horen en hoe je het actieve niveau controleert. Een functie die in de configuratie bestaat, werkt pas als de licentie die functie toestaat.

## Licentieniveaus

| Niveau | Inhoud in hoofdlijnen |
| :--- | :--- |
| Network Essentials | Basisfuncties voor switching en routing |
| Network Advantage | Uitgebreide routing en extra netwerkfuncties, bovenop Essentials |
| DNA-add-ons (Essentials en Advantage) | Termijnlicentie voor beheer, automatisering en analyse via Catalyst Center (voorheen DNA Center) |

De exacte functielijst per model en versie staat in de datasheet en de documentatie van jouw platform. Controleer die lijst voordat je een niveau kiest. Voor een functie uit een hoger niveau heb je de bijbehorende licentie en een herstart nodig. De namen van licentiepakketten veranderen geregeld.

## Het actieve niveau controleren

```cisco safe
show license summary
show version | include License|network-|dna-
```

`show license summary` toont welke licenties in gebruik zijn en hun status. In de licentietabel van `show version` zie je het huidige niveau en het niveau na de volgende herstart.

## Het niveau wijzigen

Op platforms en versies die een bootniveau kennen, wijzig je het niveau met een commando als onderstaand. Het wijzigen vereist een herstart. Controleer de werkwijze in de documentatie van jouw versie, omdat smart licensing op nieuwere versies anders werkt.

```cisco change
configure terminal
license boot level network-advantage addon dna-advantage
end
write memory
```

Een herstart is nodig om de wijziging actief te maken. Plan dit buiten kantooruren, want het hele apparaat is tijdens de herstart niet bereikbaar.

```cisco danger
! WAARSCHUWING: herstart het apparaat en onderbreekt al het verkeer.
reload
```

## Veelvoorkomende fouten

- **Functie configureren zonder licentie:** Het commando ontbreekt, wordt geweigerd of de functie wordt niet actief.
- **Herstart vergeten:** Het gekozen niveau wordt pas na een reload actief.
- **Add-on vergeten:** De DNA-add-on hoort bij het bootniveau en moet passen bij wat je hebt aangeschaft. Controleer dit voordat je herstart.

## Controle achteraf

Controleer na de herstart met `show license summary` of het gewenste niveau actief is en of de functies die je nodig hebt werken. Noteer het niveau en de datum in je beheerdocumentatie.
