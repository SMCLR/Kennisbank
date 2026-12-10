---
id: cisco-devnet-sandboxes-oefenen
title: Oefenen met Cisco DevNet Sandboxes: gratis labomgevingen voor programmeerbaarheid
category: cisco
subcategory: leren en lab
description: Gebruik een always-on of gereserveerde DevNet-sandbox om API's en automatisering op echte Cisco-software te oefenen.
kind: procedure
platform: Cisco DevNet, IOS XE
difficulty: beginner
tech: [Cisco IOS XE, RESTCONF, NETCONF, Python]
tags: [cisco devnet, sandbox, restconf, netconf, programmeerbaarheid]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: Cisco DevNet | https://developer.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

DevNet Sandboxes zijn kosteloze labomgevingen van Cisco waarin je API's, scripts en automatisering uitprobeert zonder eigen hardware. Je meldt je aan met een Cisco-account via de DevNet-website en kiest een sandbox uit de catalogus.

## Twee soorten sandboxes

| Kenmerk | Always-on | Reservering |
| --- | --- | --- |
| Beschikbaarheid | Direct te gebruiken | Voor een gekozen tijdsblok |
| Gedeeld met anderen | Ja | Nee, de omgeving is van jou |
| Toegang | Meestal rechtstreeks via internet | Vaak via een VPN-verbinding |
| Rechten | Soms beperkt | Meestal volledig beheer |
| Geschikt voor | Uitlezen, eerste API-calls | Configureren, grotere oefeningen |

Het aanbod, de hostnamen en de inloggegevens wisselen. Neem ze altijd over uit de detailpagina of de bevestigingsmail van je sandbox.

## Aan de slag

1. Meld je aan en zoek een sandbox, bijvoorbeeld met IOS XE.
2. Lees de instructies: adressen, poorten, accounts en eventuele VPN-gegevens.
3. Bij een reservering: wacht tot de omgeving klaar is en bouw de VPN op met de opgegeven client.
4. Test eerst de bereikbaarheid met SSH en daarna pas je API-call.

## Eerste API-calls

RESTCONF werkt over HTTPS. Met curl vraag je de interfaces op in JSON:

```bash
curl -k -u <gebruiker>:<wachtwoord> \
  -H "Accept: application/yang-data+json" \
  https://<sandbox-host>/restconf/data/ietf-interfaces:interfaces
```

De optie `-k` slaat de certificaatcontrole over. Dat is alleen acceptabel in een lab met een zelfondertekend certificaat.

NETCONF draait over SSH, standaard op poort 830:

```bash
ssh -p 830 -s <gebruiker>@<sandbox-host> netconf
```

Krijg je een XML-bericht met `hello` en een lijst capabilities terug, dan werkt de NETCONF-server.

## Aandachtspunten

- Zet nooit echte wachtwoorden, klantgegevens of productieconfiguraties in een sandbox, zeker niet in een gedeelde.
- Bewaar je scripts lokaal of in Git: na afloop van de reservering is de omgeving weg.
- Wijzig op always-on systemen geen instellingen waar anderen last van hebben, zoals accounts of managementinterfaces.
- Zet inloggegevens in omgevingsvariabelen en niet vast in je script.

## Controle achteraf

Je hebt via SSH en via RESTCONF antwoord gekregen, je scripts staan buiten de sandbox opgeslagen en je hebt een reservering die je niet meer nodig hebt beëindigd.

---
id: cisco-modeling-labs-cml
title: Cisco Modeling Labs (CML): echte IOS-images virtueel in een lab draaien
category: cisco
subcategory: leren en lab
description: Wat Cisco Modeling Labs is, hoe het verschilt van Packet Tracer en hoe je een eerste topologie bouwt.
kind: concept
platform: Cisco Modeling Labs 2.x
difficulty: gemiddeld
tech: [Cisco Modeling Labs, Cisco IOS XE, Virtualisatie]
tags: [cml, modeling labs, virtueel lab, virl, topologie]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: Cisco Modeling Labs | https://developer.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Cisco Modeling Labs (CML), de opvolger van VIRL, is een platform waarmee je virtuele netwerken bouwt met echte Cisco-netwerksoftware. Je beheert alles via een webinterface of API.

## CML tegenover Packet Tracer

| Kenmerk | Packet Tracer | CML |
| --- | --- | --- |
| Werking | Simulatie van gedrag | Virtualisatie van echte images |
| Commando's | Beperkte deelverzameling | Gedrag van het gebruikte image |
| Zwaarte | Draait op een eenvoudige laptop | Vraagt veel CPU en RAM |
| Kosten | Gratis voor cursisten | Betaalde licentie, met een beperkte gratis variant |
| Externe koppeling | Nauwelijks | Via external connector met je echte netwerk |

Hardwarefuncties zoals ASIC-forwarding en PoE bootst ook CML niet volledig na. Controleer de actuele edities en limieten bij Cisco.

## Installatie in hoofdlijnen

1. Download de CML-installatie en de bijbehorende reference platform-ISO met node-images via je Cisco-account.
2. Importeer de virtuele machine in een ondersteunde hypervisor, of installeer op een fysieke server.
3. Zet geneste virtualisatie aan voor de VM en koppel de reference platform-ISO.
4. Doorloop de eerste configuratie, open `https://<cml-adres>` en registreer de licentie.

Beschikbare node-types zijn onder meer IOL en IOSv (router en layer 2-switch), Catalyst 8000V, NX-OS 9000v en Linux-hosts.

## Eerste topologie

1. Maak vanaf het dashboard een nieuw lab.
2. Sleep twee routers en een switch op het canvas.
3. Trek links tussen de nodes.
4. Start het lab en wacht tot elke node volledig is opgestart.
5. Open per node de console en configureer.

```cisco change
configure terminal
hostname R1
interface Ethernet0/0
 ip address 10.0.12.1 255.255.255.0
 no shutdown
end
write memory
```

De interfacenaam hangt af van het node-type; controleer die met `show ip interface brief`.

## Lab bewaren

Exporteer het lab als YAML-bestand. Haal vooraf de configuraties van de draaiende nodes op, zodat ze in de export meekomen. Een wipe van een node of lab wist de opgeslagen toestand; exporteer dus eerst.

## Controle achteraf

Alle nodes staan op gestart, de buren zijn zichtbaar met `show cdp neighbors`, een ping tussen de routers slaagt en de export bevat je configuratie.

---
id: cisco-switchport-protected-poorten
title: Protected ports op Cisco-switches: poorten binnen hetzelfde VLAN van elkaar scheiden
category: cisco
subcategory: switching
description: Met switchport protected blokkeer je layer 2-verkeer tussen poorten op dezelfde switch, als eenvoudig alternatief voor private VLANs.
kind: procedure
platform: Cisco IOS / IOS XE (Catalyst-switches)
difficulty: gemiddeld
tech: [Cisco IOS, Switching, VLAN]
tags: [protected port, poortisolatie, private vlan edge, layer 2, gastnetwerk]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco Catalyst Software Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Apparaten in hetzelfde VLAN kunnen elkaar normaal rechtstreeks bereiken. Met `switchport protected` (ook wel private VLAN edge) stuurt de switch geen unicast-, multicast- of broadcastverkeer rechtstreeks van de ene protected port naar de andere. Handig voor gastpoorten, kioskcomputers of kamers in een hotel, zodat een besmet apparaat zijn buren niet direct kan aanvallen.

## Wat wel en niet doorgaat

| Van | Naar | Resultaat |
| --- | --- | --- |
| Protected | Protected (zelfde switch) | Geblokkeerd |
| Protected | Niet-protected (uplink, server) | Toegestaan |
| Niet-protected | Protected | Toegestaan |
| Protected op switch A | Protected op switch B | Niet geblokkeerd door deze functie |

De laatste regel is de belangrijkste beperking: de instelling werkt lokaal. Loopt het VLAN over meerdere losse switches, dan heb je private VLANs of een andere oplossing nodig.

## Configuratie

```cisco change
configure terminal
interface range GigabitEthernet1/0/1 - 20
 switchport mode access
 switchport access vlan 30
 switchport protected
end
write memory
```

Zet de uplink naar de gateway niet op protected, anders verliezen de clients hun verbinding naar buiten.

Optioneel voorkom je dat verkeer met een onbekend doel-MAC-adres naar zo'n poort wordt geflood:

```cisco change
configure terminal
interface range GigabitEthernet1/0/1 - 20
 switchport block unicast
 switchport block multicast
end
```

Test het blokkeren van multicast goed: diensten die daarvan afhankelijk zijn kunnen stoppen.

## Protected port of private VLAN

| Eigenschap | Protected port | Private VLAN |
| --- | --- | --- |
| Configuratie | Eén commando per poort | Primaire en secundaire VLANs |
| Bereik | Eén switch (of stack) | Over meerdere switches |
| Groepen die wel onderling praten | Niet mogelijk | Community VLAN |

## Let op de gateway

Een router of layer 3-switch kan verkeer tussen twee clients alsnog doorsturen, bijvoorbeeld als local proxy ARP aanstaat. Wil je volledige scheiding, controleer dan ook de ACL's op de gateway.

## Controle achteraf

```cisco safe
show interfaces GigabitEthernet1/0/1 switchport
```

De uitvoer meldt `Protected: true`. Ping daarna van client naar client (moet mislukken) en van client naar de gateway (moet slagen).

---
id: cisco-stackwise-virtual-concept
title: Cisco StackWise Virtual: twee Catalyst-switches als één logische switch
category: cisco
subcategory: switching
description: De werking van StackWise Virtual, met SVL, dual-active-detectie en het verschil met gewone stacking.
kind: concept
platform: Cisco IOS XE (Catalyst 9400, 9500, 9600)
difficulty: gevorderd
tech: [Cisco IOS XE, StackWise Virtual, EtherChannel]
tags: [stackwise virtual, svl, dual-active detection, redundantie, mec]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco Catalyst StackWise Virtual Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

StackWise Virtual, de opvolger van VSS, laat twee gelijke Catalyst-switches werken als één logisch apparaat met één configuratie en één control plane. Eén chassis is Active, het andere Standby; beide sturen verkeer door. Access-switches verbinden met een Multichassis EtherChannel (MEC) naar beide, zodat Spanning Tree geen uplink hoeft te blokkeren.

## Verschil met gewone stacking

| Kenmerk | StackWise (stackkabels) | StackWise Virtual |
| --- | --- | --- |
| Koppeling | Speciale stackpoorten en kabels | Ethernetpoorten, ook via glasvezel |
| Aantal leden | Meerdere (typisch tot 8) | Twee |
| Afstand | Binnen één kast of rek | Kan over verschillende ruimtes |
| Typische laag | Access | Distributie en core |

## Onderdelen

- **SVL (StackWise Virtual Link)**: een of meer snelle links (10 Gbit/s of hoger) die controle- en dataverkeer tussen de chassis dragen. Gebruik er minstens twee.
- **Domeinnummer**: gelijk op beide switches.
- **DAD (Dual-Active Detection)**: merkt dat de SVL volledig is uitgevallen en beide switches Active dreigen te worden. Dit kan via een aparte directe DAD-link of via enhanced PAgP over een MEC.

Valt de SVL uit, dan gaat bij gedetecteerde dual-active de oorspronkelijke Active in recovery mode en schakelt zijn poorten uit. Herstel eerst de SVL en herstart daarna die switch als dat niet vanzelf gebeurt.

## Configuratie in hoofdlijnen

Voorwaarden: gelijke modellen, dezelfde IOS XE-versie en passende licentie. Plan een onderhoudsvenster, want er zijn herstarts nodig. Geef de tweede switch vooraf nummer 2 met `switch 1 renumber 2`; na de herstart heten zijn poorten `2/0/x`. Op beide switches (gebruik op de tweede `TenGigabitEthernet2/0/1`):

```cisco change
configure terminal
stackwise-virtual
 domain 10
exit
interface TenGigabitEthernet1/0/1
 stackwise-virtual link 1
end
write memory
reload
```

DAD-link, na het vormen van het paar (daarna opslaan en herstarten):

```cisco change
configure terminal
interface TenGigabitEthernet1/0/3
 stackwise-virtual dual-active-detection
interface TenGigabitEthernet2/0/3
 stackwise-virtual dual-active-detection
end
```

De exacte volgorde en poortkeuze verschillen per model; volg de handleiding van je release.

## Controle achteraf

```cisco safe
show switch
show stackwise-virtual
show stackwise-virtual link
show stackwise-virtual dual-active-detection
```

Er zijn een Active en een Standby, de SVL-poorten zijn up en gebundeld en DAD staat geconfigureerd.

---
id: cisco-stacklid-vervangen-renumber
title: Een lid van een Cisco-switchstack vervangen: renumber, priority en provisioning
category: cisco
subcategory: switching
description: Stappen om een defect stacklid te vervangen zonder dat poortconfiguratie of switchnummers verloren gaan.
kind: procedure
platform: Cisco IOS XE (stackbare Catalyst-switches)
difficulty: gevorderd
tech: [Cisco IOS XE, StackWise]
tags: [stack, vervangen, renumber, provisioning, rma]
wp: [B1-K1-W3, P2-K2-W2]
status: general
source: Cisco Catalyst Stack Management Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De configuratie van de poorten hangt aan het switchnummer (`GigabitEthernet3/0/1` hoort bij lid 3). Krijgt de vervangende switch hetzelfde nummer en is het hetzelfde model, dan neemt hij de opgeslagen (provisioned) configuratie over.

## Voorbereiden

```cisco safe
show switch
show version
show running-config | include provision
```

- Maak een back-up van de configuratie buiten de stack.
- Noteer model, nummer en prioriteit van het defecte lid, de softwareversie, de installatiemodus en het licentieniveau.
- Label alle netwerkkabels op de defecte switch.

## Nieuwe switch los voorbereiden

Zet de vervanger apart aan, zonder stackkabels. Breng hem op dezelfde softwareversie en licentie. Geef hem het juiste nummer en een lage prioriteit:

```cisco change
switch 1 priority 1
switch 1 renumber 3
```

Het nieuwe nummer wordt pas actief na een herstart. Herstart, controleer met `show switch` en zet de switch uit. Op klassieke IOS zijn dit configuratiecommando's in plaats van EXEC-commando's.

## Wisselen

1. Zet de defecte switch uit en verwijder voeding en stackkabels.
2. Monteer de vervanger en sluit eerst de stackkabels aan, zodat de ring weer compleet is.
3. Verplaats de netwerkkabels volgens de labels.
4. Zet de nieuwe switch aan terwijl de rest van de stack blijft draaien.

## Provisioning

Het commando `switch 3 provision <model>` legt in configuratiemodus vooraf een lid vast. Bij een vervanging bestaat die regel al.

| Situatie | Gevolg |
| --- | --- |
| Zelfde nummer en model | Configuratie wordt toegepast |
| Zelfde nummer, ander model | Poortconfiguratie kan niet volledig overkomen |
| Ander nummer | Lid verschijnt als extra switch zonder jouw instellingen |

Kies je bewust een ander model, zet de poortconfiguratie dan na het toevoegen opnieuw vanuit de back-up. Het commando `no switch 3 provision` wist de configuratie van de poorten van lid 3; gebruik het alleen als je dat wilt en de back-up klopt.

## Controle achteraf

```cisco safe
show switch
show switch stack-ports
show interfaces status
```

Lid 3 staat op `Ready` (niet `V-Mismatch` of `Provisioned`), alle stackpoorten melden `OK` en de poorten hebben hun oude VLAN en beschrijving. Sla de configuratie daarna op.

---
id: cisco-l2-traceroute-mac
title: Layer 2-traceroute op Cisco: het pad van een MAC-adres door switches volgen
category: cisco
subcategory: troubleshooting
description: Met traceroute mac maak je zichtbaar via welke switches en poorten verkeer tussen twee hosts loopt.
kind: troubleshooting
platform: Cisco IOS / IOS XE (Catalyst-switches)
difficulty: gemiddeld
tech: [Cisco IOS, Switching, CDP]
tags: [traceroute mac, layer 2, mac-adres, cdp, padanalyse]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Cisco Catalyst Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gewone traceroute toont alleen routers. Met `traceroute mac` zie je ook de switches tussen een bron- en doeladres, met per switch de inkomende en uitgaande poort. Zo vind je snel een onverwachte omweg of de poort waar een host echt hangt.

## Voorwaarden

- CDP staat aan op alle apparaten in het pad.
- De switches kunnen elkaar via IP bereiken.
- Beide adressen zijn unicast-MAC-adressen in hetzelfde VLAN en bekend in de MAC-tabel.
- Maximaal tien hops.
- Een poort met meerdere CDP-buren (bijvoorbeeld via een hub) wordt niet ondersteund.
- De functie is niet uitgeschakeld. Om veiligheidsredenen staat soms `no l2 traceroute` in de configuratie.

## Gebruik

Zoek eerst de MAC-adressen en het VLAN op:

```cisco safe
show ip arp 10.1.10.25
show mac address-table address 0011.2233.4455
```

Voer daarna de trace uit:

```cisco safe
traceroute mac 0011.2233.4455 0066.7788.99aa vlan 10
traceroute mac 0011.2233.4455 0066.7788.99aa vlan 10 detail
```

Heb je alleen IP-adressen uit hetzelfde subnet, dan laat je de switch ze via ARP vertalen:

```cisco safe
traceroute mac ip 10.1.10.25 10.1.10.50
```

## Foutmeldingen duiden

| Verschijnsel | Waarschijnlijke oorzaak |
| --- | --- |
| Bron of doel niet gevonden | MAC-adres verouderd uit de tabel: eerst pingen |
| Trace stopt halverwege | CDP uit, of een switch van een ander merk in het pad |
| Vraagt om een VLAN | Adres komt in meer dan één VLAN voor |
| Commando onbekend of geweigerd | Platform ondersteunt het niet of het is uitgeschakeld |

## Handmatig alternatief

Werkt de functie niet, loop dan hop voor hop:

```cisco safe
show mac address-table address 0066.7788.99aa
show cdp neighbors GigabitEthernet1/0/48 detail
```

Log in op de buur achter die poort en herhaal tot je op een access-poort uitkomt. Gebruik `show lldp neighbors detail` voor apparatuur zonder CDP.

## Controle achteraf

Vergelijk het gevonden pad met je tekening en met de verwachte Spanning Tree-route. Wijkt het af, controleer dan root bridge en geblokkeerde poorten, en leg de bevinding vast in het ticket.

---
id: cisco-epc-monitor-capture-iosxe
title: Embedded Packet Capture op IOS XE: verkeer vastleggen met monitor capture
category: cisco
subcategory: troubleshooting
description: Leg rechtstreeks op een Cisco-apparaat pakketten vast, filter ze en exporteer ze als pcap voor Wireshark.
kind: command
platform: Cisco IOS XE
difficulty: gevorderd
tech: [Cisco IOS XE, Wireshark, ACL]
tags: [epc, monitor capture, pcap, packet capture, wireshark]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Cisco IOS XE Embedded Packet Capture Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Embedded Packet Capture (EPC) onderzoek je verkeer zonder SPAN-poort of extra laptop. De capture staat in een buffer op het apparaat. De opdrachten geef je in privileged EXEC; ze komen niet in de startconfiguratie. De syntaxis verschilt per platform en release, dus gebruik `?` bij twijfel.

Een capture kan persoonsgegevens en onversleutelde wachtwoorden bevatten. Zorg voor toestemming en filter zo smal mogelijk.

## Filter maken

```cisco change
configure terminal
ip access-list extended CAP-FILTER
 permit ip host 10.1.10.25 host 10.1.20.10
 permit ip host 10.1.20.10 host 10.1.10.25
end
```

## Capture instellen en uitvoeren

```cisco admin
monitor capture CAP interface GigabitEthernet1/0/1 both
monitor capture CAP access-list CAP-FILTER
monitor capture CAP buffer size 10
monitor capture CAP limit duration 60
monitor capture CAP start
```

Reproduceer nu het probleem en stop daarna:

```cisco admin
monitor capture CAP stop
```

## Bekijken en exporteren

```cisco safe
show monitor capture CAP
show monitor capture CAP buffer brief
```

```cisco admin
monitor capture CAP export flash:cap.pcap
copy flash:cap.pcap scp:
```

Op routers heet de lokale opslag meestal `bootflash:`. Open het bestand daarna in Wireshark.

| Onderdeel | Betekenis |
| --- | --- |
| `both`, `in`, `out` | Richting op de interface |
| `buffer size` | Grootte in MB |
| `limit duration` | Stopt automatisch na een aantal seconden |
| `control-plane` | Alternatief capturepunt voor verkeer van en naar de CPU |

Op switches is de capture bedoeld voor foutzoeken, niet voor volledige opname op lijnsnelheid: bij veel verkeer kunnen pakketten ontbreken.

## Opruimen

Deze opdrachten verwijderen de capturedefinitie en het bestand. Controleer eerst of de export gelukt is.

```cisco admin
no monitor capture CAP
delete flash:cap.pcap
```

Verwijder ook de tijdelijke ACL met `no ip access-list extended CAP-FILTER` in configuratiemodus.

## Controle achteraf

`show monitor capture` toont geen actieve capture meer, het pcap-bestand opent in Wireshark met verkeer in beide richtingen en de tijdelijke ACL en bestanden zijn opgeruimd.

---
id: cisco-eigrp-stub-routers
title: EIGRP stub-routers instellen voor vestigingen
category: cisco
subcategory: routing
description: Hoe EIGRP stub het query-verkeer beperkt en welke stub-opties je kiest voor een vestigingsrouter.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, EIGRP, WAN]
tags: [eigrp stub, query, stuck in active, hub and spoke, vestiging]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco IOS IP Routing EIGRP Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verliest EIGRP een route zonder feasible successor, dan vraagt de router zijn buren met query's om een alternatief. In een hub-and-spoke-netwerk gaan die ook naar alle vestigingen, terwijl die nooit een bruikbaar pad naar elders hebben. Trage antwoorden over WAN-links kunnen leiden tot `stuck in active`. Een stub-router meldt zijn rol aan de buren, die hem daarna geen query's meer sturen. Hij dient ook niet als doorvoerroute.

## Stub-opties

| Optie | Wat de vestiging adverteert |
| --- | --- |
| `connected` | Direct verbonden netwerken (via `network` of redistributie) |
| `summary` | Samengevatte routes |
| `static` | Statische routes, mits geredistribueerd |
| `redistributed` | Routes uit andere bronnen, mits geredistribueerd |
| `receive-only` | Niets; niet te combineren met andere opties |

Zonder opties staat `eigrp stub` gelijk aan `connected summary`. Dat is voor de meeste vestigingen goed. Kies `receive-only` alleen als de hub het vestigingsnet op een andere manier kent, bijvoorbeeld bij NAT.

## Configuratie op de vestigingsrouter

Classic mode:

```cisco change
configure terminal
router eigrp 100
 eigrp stub connected summary
end
```

Named mode:

```cisco change
configure terminal
router eigrp BEDRIJF
 address-family ipv4 unicast autonomous-system 100
  eigrp stub connected summary
end
```

De nabuurschap wordt bij deze wijziging opnieuw opgebouwd. Voer het dus gepland uit en werk niet zonder terugvalpad op afstand.

## Veelgemaakte fouten

- Stub op de hub of op een transitrouter: netwerken erachter verdwijnen.
- Een statische route op de vestiging verwachten zonder `static` en `redistribute static`.
- Een vestiging met een tweede router erachter als stub instellen zonder te controleren welke routes door moeten; daarvoor bestaat de optie `leak-map`.

## Controle achteraf

Op de hub:

```cisco safe
show ip eigrp neighbors detail
show ip route eigrp
```

Bij de vestiging staat dat het een stub peer is en dat query's worden onderdrukt, en de vestigingsnetwerken staan in de routingtabel. Op de vestiging bevestigt `show ip protocols` de stub-instelling.

---
id: cisco-eigrp-authenticatie-key-chain
title: EIGRP-authenticatie met een key chain (MD5 en HMAC-SHA-256)
category: cisco
subcategory: routing
description: Authenticeer EIGRP-buren met key chains of HMAC-SHA-256 en wissel sleutels zonder de nabuurschap te verliezen.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, EIGRP, Security]
tags: [eigrp authenticatie, key chain, md5, hmac-sha-256, sleutelwissel]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco IOS IP Routing EIGRP Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met authenticatie accepteert een router alleen EIGRP-pakketten van buren die de juiste sleutel kennen. Zo kan een onbekende router op een segment geen routes injecteren. Het verkeer wordt niet versleuteld.

## Key chain maken

```cisco change
configure terminal
key chain EIGRP-KEYS
 key 1
  key-string <wachtwoord>
end
```

Sleutelnummer en sleuteltekst moeten bij beide buren overeenkomen. De naam van de key chain mag verschillen.

## MD5 in classic mode

```cisco change
configure terminal
interface GigabitEthernet0/0
 ip authentication mode eigrp 100 md5
 ip authentication key-chain eigrp 100 EIGRP-KEYS
end
```

## Named mode

```cisco change
configure terminal
router eigrp BEDRIJF
 address-family ipv4 unicast autonomous-system 100
  af-interface GigabitEthernet0/0
   authentication mode md5
   authentication key-chain EIGRP-KEYS
end
```

HMAC-SHA-256 is sterker en alleen in named mode beschikbaar. Je geeft het wachtwoord dan in het commando zelf op, binnen de `af-interface`:

```cisco change
authentication mode hmac-sha-256 <wachtwoord>
```

Ondersteuning voor key chains in combinatie met SHA verschilt per release; controleer dit voordat je op sleutelrotatie rekent.

## Sleutels wisselen met lifetimes

EIGRP verzendt met de laagst genummerde geldige sleutel. Zorg voor juiste tijd via NTP en laat de perioden overlappen.

```cisco change
configure terminal
key chain EIGRP-KEYS
 key 1
  accept-lifetime 00:00:00 1 January 2027 23:59:59 8 February 2027
  send-lifetime 00:00:00 1 January 2027 23:59:59 31 January 2027
 key 2
  key-string <wachtwoord>
  accept-lifetime 00:00:00 25 January 2027 infinite
  send-lifetime 00:00:00 31 January 2027 infinite
end
```

Rol eerst key 2 op alle routers uit, ruim voor het wisselmoment. Verwijder key 1 pas als de overlap voorbij is. Laat nooit alle sleutels verlopen.

Het aanzetten van authenticatie verbreekt de nabuurschap tot beide kanten klaar zijn. Begin aan de verre kant als je via die link beheert, of zorg voor console-toegang.

## Controle achteraf

```cisco safe
show key chain
show ip eigrp interfaces detail
show ip eigrp neighbors
```

De interface meldt de gekozen authenticatiemodus, de juiste sleutel is geldig en alle buren zijn terug met oplopende uptime.

---
id: cisco-ibgp-next-hop-self
title: iBGP op Cisco IOS: next-hop-self en update-source loopback
category: cisco
subcategory: routing
description: Waarom iBGP-routes onbruikbaar kunnen zijn en hoe next-hop-self en peering op loopbacks dat oplossen.
kind: troubleshooting
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, BGP, OSPF]
tags: [ibgp, next-hop-self, update-source, loopback, bgp]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Cisco IOS IP Routing BGP Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een edge-router leert via eBGP een prefix en geeft die door aan een iBGP-buur. Standaard blijft de next-hop het adres van de externe provider. Kent de interne router dat netwerk niet, dan is de route ongeldig en komt hij niet in de routingtabel.

## Herkennen

```cisco safe
show ip bgp
show ip bgp 203.0.113.0
show ip route 198.51.100.1
```

| Waarneming | Betekenis |
| --- | --- |
| Prefix met `*` maar zonder `>` | Niet als beste pad gekozen |
| `(inaccessible)` achter de next-hop | Next-hop niet bereikbaar |
| Sessie in `Idle` of `Active` | Peering zelf werkt niet |

## Oplossing

Gebruik loopbackadressen voor de peering en maak die bereikbaar via de IGP, bijvoorbeeld OSPF. Dan overleeft de sessie de uitval van één fysieke link zolang er een ander pad is.

Op R1 (edge, loopback 10.255.0.1):

```cisco change
configure terminal
interface Loopback0
 ip address 10.255.0.1 255.255.255.255
 ip ospf 1 area 0
router bgp 65001
 neighbor 10.255.0.2 remote-as 65001
 neighbor 10.255.0.2 update-source Loopback0
 neighbor 10.255.0.2 next-hop-self
end
```

Op R2 (intern, loopback 10.255.0.2):

```cisco change
configure terminal
router bgp 65001
 neighbor 10.255.0.1 remote-as 65001
 neighbor 10.255.0.1 update-source Loopback0
end
```

- `update-source` zorgt dat de router zijn loopback als bronadres gebruikt. Zonder dit komt het adres niet overeen met het `neighbor`-statement aan de andere kant.
- `next-hop-self` vervangt de externe next-hop door het eigen peeringadres. Stel het in op de router die de eBGP-routes doorgeeft.

Bij named of address-family-configuratie zet je `next-hop-self` binnen `address-family ipv4`.

Een alternatief is het providersubnet in de IGP opnemen (als passive interface). Dat vergroot de IGP en is meestal minder overzichtelijk.

## Wijziging activeren

Een zachte reset stuurt de routes opnieuw zonder de sessie te verbreken:

```cisco admin
clear ip bgp 10.255.0.2 soft out
```

## Controle achteraf

`show ip bgp summary` toont de sessie met een aantal ontvangen prefixen. Op R2 staat de next-hop op 10.255.0.1, heeft de prefix `*>` en verschijnt hij in `show ip route bgp`. Test met een ping vanaf een intern netwerk en controleer dat de provider ook een retourroute naar dat netwerk heeft.
