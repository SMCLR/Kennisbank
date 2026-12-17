---
id: cisco-ospfv3-address-families
title: OSPFv3 address families: IPv4 en IPv6 in één routingproces
category: cisco
subcategory: Routing
description: Richt OSPFv3 met een IPv4- en een IPv6-address-family in op één routingproces en controleer beide routingtabellen.
kind: procedure
platform: Cisco IOS XE-routers
difficulty: gevorderd
tech: [OSPFv3, OSPF, IPv4, IPv6, IOS XE]
tags: [ospfv3, address-family, ipv6, routing, buren]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco IOS XE IP Routing Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

OSPFv3 is de versie van OSPF voor IPv6. In IOS XE kan één OSPFv3-proces ook IPv4-routes uitwisselen. Dat gebeurt met een address-family per protocolversie. Je krijgt dan één routingproces met twee routingtabellen: een voor IPv4 en een voor IPv6. Dit artikel laat zien hoe je dat inricht op twee routers in je lab en hoe je beide tabellen controleert.

## Topologie en adresplan

Router R1 en R2 zijn verbonden via GigabitEthernet0/0. Op beide routers staat ook een loopback-interface.

| Apparaat | Interface | IPv4 | IPv6 | Router-ID |
| --- | --- | --- | --- | --- |
| R1 | Gi0/0 | 10.0.12.1/24 | 2001:db8:12::1/64 | 1.1.1.1 |
| R1 | Lo0 | 1.1.1.1/32 | 2001:db8:1::1/128 | |
| R2 | Gi0/0 | 10.0.12.2/24 | 2001:db8:12::2/64 | 2.2.2.2 |
| R2 | Lo0 | 2.2.2.2/32 | 2001:db8:2::2/128 | |

## Configuratie

Zet op beide routers eerst IPv6-routering aan. Gebruik daarna per router het eigen router-ID en de adressen uit de tabel. Hieronder staat R1.

```text
ipv6 unicast-routing
!
router ospfv3 1
 router-id 1.1.1.1
 address-family ipv4 unicast
 exit-address-family
 address-family ipv6 unicast
 exit-address-family
!
interface GigabitEthernet0/0
 ip address 10.0.12.1 255.255.255.0
 ipv6 address 2001:db8:12::1/64
 no shutdown
 ospfv3 1 ipv4 area 0
 ospfv3 1 ipv6 area 0
!
interface Loopback0
 ip address 1.1.1.1 255.255.255.255
 ipv6 address 2001:db8:1::1/128
 ospfv3 1 ipv4 area 0
 ospfv3 1 ipv6 area 0
```

Elke interface krijgt per address-family één regel `ospfv3 <proces> <afi> area <gebied>`. Zo kies je per interface welke protocolversie erop meedoet.

## Verificatie

```text
show ospfv3 neighbor
show ip route ospfv3
show ipv6 route ospf
```

Verwacht resultaat: de buur van de andere router staat op status FULL. In de IPv4-tabel staat 2.2.2.2/32 en in de IPv6-tabel staat 2001:db8:2::2/128.

## Veelgemaakte fouten

- Een interface heeft `ospfv3 1 ipv6 area 0`, maar de address-family ipv6 ontbreekt in het proces.
- Beide routers gebruiken hetzelfde router-ID.
- `ipv6 unicast-routing` is vergeten, waardoor IPv6-routes ontbreken.
- De areanummers verschillen tussen de twee kanten van de verbinding.

## Controle achteraf

Ping vanaf R1 naar 2.2.2.2 en naar 2001:db8:2::2. Beide pings moeten slagen. Controleer daarna met `show ospfv3 neighbor` of de buur stabiel op FULL blijft.

---
id: cisco-no-service-password-recovery
title: Wachtwoordherstel blokkeren met no service password-recovery: werking en risico's
category: cisco
subcategory: Beveiliging
description: Beschrijft wat er gebeurt bij een herstelpoging als deze functie aan staat en waarom een externe back-up dan nodig is.
kind: concept
platform: Cisco IOS XE-routers en -switches
difficulty: gemiddeld
tech: [Cisco IOS XE, ROMmon, startup-configuratie, wachtwoordherstel]
tags: [wachtwoordherstel, rommon, back-up, beveiliging, configuratie]
wp: [B1-K1-W2, P2-K1-W1]
status: general
source: Cisco IOS XE Security Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wie fysiek bij een router of switch kan, kan met de standaard wachtwoordherstelprocedure toegang krijgen tot de configuratie. Dat is handig als je zelf je wachtwoord bent kwijtgeraakt, maar het is ook een risico. Met `no service password-recovery` schakel je die route uit. Dit artikel legt uit wat er dan gebeurt, hoe je het instelt en waarom je eerst een back-up nodig hebt.

## Wat er gebeurt

Bij de standaardprocedure op een router onderbreek je het opstarten met de Break-toets en kom je in ROMmon (op Catalyst-switches gebruik je meestal de Mode-knop). Daar zorg je dat het toestel start zonder de opgeslagen configuratie te laden. Daarna kun je een nieuw wachtwoord instellen.

Met `no service password-recovery` werkt die route niet meer met behoud van de configuratie. Wie het opstarten toch onderbreekt, krijgt de melding dat herstel is uitgeschakeld en kan alleen verder door de opgeslagen configuratie te laten wissen. Het toestel start dan met de standaardinstellingen. De exacte procedure verschilt per platform.

> [!WAARSCHUWING]
> Zet deze instelling nooit aan zonder werkende back-up. Zonder kopie van de configuratie moet je het toestel helemaal opnieuw inrichten. Controleer ook vooraf dat het toestel zelfstandig een geldig image opstart: ROMmon is hierna niet vrij toegankelijk om een opstartprobleem op te lossen.

## Eerst een back-up maken

Sla de configuratie op een server in je lab op, voordat je de instelling aanzet.

```text
copy running-config tftp:
```

Het toestel vraagt daarna om het adres van de server en de bestandsnaam. Gebruik voor het adres `<server-ip>` en voor de naam bijvoorbeeld `<router-naam>-config.txt`. Op een switch staan VLAN's mogelijk ook in `vlan.dat`; bewaar dat bestand apart.

## Instellen en controleren

Controleer in de documentatie van je platform of het commando op jouw model en IOS XE-versie wordt ondersteund en welke bevestiging het vraagt.

```text
configure terminal
 no service password-recovery
end
write memory
show running-config | include password-recovery
```

Verwacht resultaat: de uitvoer toont de regel `no service password-recovery`.

## Veelgemaakte fouten

- De instelling aanzetten zonder back-up.
- Een back-up maken die nooit is teruggezet. Een back-up is pas bewezen als je hem op een lab-toestel hebt teruggezet.
- Verwachten dat het commando het wachtwoord zelf herstelt. Het voorkomt alleen de herstelroute.
- De configuratie alleen op het toestel zelf bewaren. Bij diefstal of schade is die dan ook weg.

## Controle achteraf

Controleer met `show running-config | include password-recovery` of de instelling actief is. Zet de back-up daarna terug op een lab-router en controleer of de configuratie volledig terugkomt.

---
id: cisco-username-secret-type-8-9
title: Sterke wachtwoordhashes op Cisco IOS: algorithm-type sha256 en scrypt (type 8 en 9)
category: cisco
subcategory: Beveiliging
description: Vergelijkt de wachtwoordtypen 5, 8 en 9 en laat zien hoe je gebruikers en enable secret met een sterke hash aanmaakt.
kind: procedure
platform: Cisco IOS XE-routers en -switches
difficulty: gemiddeld
tech: [Cisco IOS XE, username, enable secret, PBKDF2, scrypt]
tags: [wachtwoordhash, type 8, type 9, scrypt, enable secret]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Cisco IOS XE Security Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wachtwoorden horen in een configuratie niet als leesbare tekst te staan, en ook een oude MD5-hash is zwak. Cisco IOS kent meerdere hashtypen. Dit artikel vergelijkt de types 5, 8 en 9 en laat zien hoe je gebruikers en het enable-wachtwoord met een sterke hash aanmaakt.

## Hashtypen

| Type | Methode | Advies |
| --- | --- | --- |
| 7 | Eenvoudige, omkeerbare versleuteling (`password 7`) | Niet gebruiken. Online tools kunnen het ontcijferen. |
| 5 | MD5 | Vermijden. Te snel om te kraken. |
| 8 | PBKDF2 met SHA-256 | Sterk. Goede keuze als je IOS-versie het ondersteunt. |
| 9 | scrypt | Het sterkst van deze drie. Gebruik dit als het kan. |

Je kiest het type met het argument `algorithm-type`. De hash zelf maakt het toestel.

## Configuratie

Vervang `<wachtwoord>` door je eigen wachtwoord. Schrijf het wachtwoord nooit in een document of voorbeeld.

```text
configure terminal
 username beheer privilege 15 algorithm-type scrypt secret <wachtwoord>
 username monitor privilege 1 algorithm-type sha256 secret <wachtwoord>
 enable algorithm-type scrypt secret <wachtwoord>
end
write memory
```

Gebruik je de naam van een bestaande gebruiker, dan wijzig je die gebruiker. Heeft die nog een `password` in plaats van een `secret`, dan kan IOS het commando weigeren en moet je de gebruiker eerst opnieuw aanmaken. Doe dat nooit met het account waarmee je zelf bent ingelogd zonder een tweede werkend beheeraccount, en houd je huidige sessie open tot je de nieuwe login hebt getest.

## Verificatie

```text
show running-config | include username
show running-config | include enable secret
```

Verwacht resultaat: de hash begint met `$9$` bij type 9 of met `$8$` bij type 8. Een hash die met `$1$` begint, is type 5 en moet je vervangen.

## Veelgemaakte fouten

- Het gekozen type wordt niet ondersteund op je IOS-versie. Check dit met `username beheer algorithm-type ?`.
- `service password-encryption` maakt wachtwoorden niet veilig. Het zet leesbare wachtwoorden alleen om naar het omkeerbare type 7.
- Hetzelfde wachtwoord op meerdere apparaten gebruiken. Wordt het op één apparaat achterhaald, dan liggen de andere apparaten ook open.
- Een bestaand type 5-wachtwoord laten staan. Het verdwijnt pas als je de gebruiker opnieuw instelt.

## Controle achteraf

Log in op het toestel met het nieuwe account en voer daarna `enable` uit met het nieuwe enable-wachtwoord. Controleer met de verificatiecommando's of er geen type 5- of type 7-hashes meer in de configuratie staan.

---
id: cisco-port-security-ip-telefoon
title: Port security op een poort met IP-telefoon en pc: maximum per VLAN instellen
category: cisco
subcategory: Beveiliging
description: Legt uit waarom een telefoon op het data- en voice-VLAN meetelt en hoe je het maximum per VLAN instelt.
kind: procedure
platform: Cisco Catalyst-switches met IOS XE
difficulty: gemiddeld
tech: [port security, voice VLAN, IOS XE, Catalyst, CDP]
tags: [port-security, voice-vlan, ip-telefoon, mac-adres, maximum]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: Cisco Catalyst IOS XE Security Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een poort met een IP-telefoon en een pc erachter zie je op de switch twee MAC-adressen. De pc stuurt verkeer op het data-VLAN, de telefoon op het voice-VLAN. Stel je port security in met één totaalmaximum, dan wordt de poort al snel geblokkeerd. Dit artikel laat zien hoe je het maximum per VLAN instelt.

## Waarom de telefoon meetelt

De telefoon stuurt zijn eigen verkeer getagd op het voice-VLAN. Het verkeer van de pc gaat ongetagd over het access-VLAN. Port security telt elk MAC-adres op de poort. Met `switchport port-security maximum 1` zijn twee adressen al te veel. Een maximum per VLAN lost dat op: één adres op het data-VLAN en één op het voice-VLAN.

## Topologie

| Onderdeel | Waarde |
| --- | --- |
| Switchpoort | GigabitEthernet1/0/5 |
| Access-VLAN (pc) | 10 |
| Voice-VLAN (telefoon) | 20 |

## Configuratie

```text
interface GigabitEthernet1/0/5
 switchport mode access
 switchport access vlan 10
 switchport voice vlan 20
 switchport port-security
 switchport port-security maximum 2
 switchport port-security maximum 1 vlan access
 switchport port-security maximum 1 vlan voice
 switchport port-security mac-address sticky
 switchport port-security violation restrict
```

Het totale maximum van de poort is standaard 1. Verhoog dat eerst naar 2; de maxima per VLAN vallen binnen dit totaal. Sommige telefoons sturen tijdens het opstarten ook frames op het access-VLAN. Zie je daardoor overtredingen, geef dan het access-VLAN een maximum van 2 en de poort een totaal van 3.

Met `violation restrict` blijft de poort open, maar worden onbekende adressen geweigerd en wordt de overtreding geteld. Met `shutdown` schakelt de poort zichzelf uit.

## Verificatie

```text
show port-security interface GigabitEthernet1/0/5
show port-security address
```

Verwacht resultaat: `Violation Mode` staat op Restrict en `Security Violation Count` op 0. In de adreslijst staan twee geleerde adressen, een op VLAN 10 voor de pc en een op VLAN 20 voor de telefoon.

## Veelgemaakte fouten

- Het totale maximum staat nog op de standaardwaarde 1. Dan weigert de switch het tweede adres, ook als je per VLAN een maximum hebt bedacht.
- Het voice-VLAN bestaat niet op de switch. Controleer dit met `show vlan brief`.
- Een vervangen telefoon of pc blijft als sticky adres staan. Wis de geleerde adressen met `clear port-security sticky interface GigabitEthernet1/0/5`.
- De violation mode staat nog op de standaard `shutdown`, waardoor de poort na een overtreding err-disabled raakt. Bekijk dit met `show interfaces status err-disabled`.

## Controle achteraf

Sluit de telefoon en de pc aan en controleer of beide adressen in de lijst staan. Sla de configuratie daarna op met `write memory`, anders zijn de sticky adressen na een herstart weg.

---
id: cisco-asa-nameif-security-level
title: Cisco ASA-interfaces inrichten: nameif, security-level en same-security-traffic
category: cisco
subcategory: Beveiliging
description: Beschrijft hoe security levels het standaardgedrag tussen inside, outside en DMZ bepalen.
kind: reference
platform: Cisco ASA met ASA-software 9.x
difficulty: gevorderd
tech: [Cisco ASA, nameif, security-level, access-group]
tags: [nameif, security-level, same-security-traffic, dmz, interfaces]
wp: [B1-K1-W3, P2-K1-W1]
status: general
source: Cisco ASA Series General Operations CLI Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een Cisco ASA krijgt elke interface een naam (`nameif`) en een beveiligingsniveau (`security-level`). Het niveau is een getal van 0 tot 100. Hoe hoger het getal, hoe vertrouwder de zone. Het niveau bepaalt zonder extra regels welk verkeer mag. Dit artikel laat zien hoe je inside, outside en DMZ inricht en wat het standaardgedrag is.

## Standaardgedrag

| Richting | Standaard |
| --- | --- |
| Van hoog naar laag (bijvoorbeeld inside naar outside) | Toegestaan. Het retourverkeer wordt automatisch toegelaten. |
| Van laag naar hoog (bijvoorbeeld DMZ naar inside) | Geblokkeerd, tenzij een access-list dit toestaat. |
| Tussen interfaces met hetzelfde niveau | Geblokkeerd, tenzij `same-security-traffic` is ingeschakeld. |

## Configuratie

```text
interface GigabitEthernet0/0
 nameif outside
 security-level 0
 ip address 203.0.113.2 255.255.255.248
 no shutdown
!
interface GigabitEthernet0/1
 nameif inside
 security-level 100
 ip address 10.10.1.1 255.255.255.0
 no shutdown
!
interface GigabitEthernet0/2
 nameif dmz
 security-level 50
 ip address 10.10.2.1 255.255.255.0
 no shutdown
```

Wil je verkeer tussen twee interfaces met hetzelfde niveau toestaan, dan schakel je dat expliciet in:

```text
same-security-traffic permit inter-interface
```

Voor verkeer van de DMZ naar inside heb je een access-list nodig. Die bind je met `in` aan de DMZ-interface, omdat het verkeer daar binnenkomt.

```text
access-list DMZ-NAAR-INSIDE extended permit tcp host 10.10.2.10 host 10.10.1.20 eq 443
access-group DMZ-NAAR-INSIDE in interface dmz
```

## Verificatie

```text
show nameif
show interface ip brief
show running-config | include same-security
show access-list DMZ-NAAR-INSIDE
ping inside 10.10.1.20
```

Verwacht resultaat: `show nameif` toont elke interface met de juiste naam en het juiste niveau. De ping test alleen of de ASA de host op inside bereikt; hij zegt niets over de security levels of de access-list.

## Veelgemaakte fouten

- Twee interfaces hebben hetzelfde niveau. Verkeer tussen beide wordt dan geblokkeerd.
- De access-group staat op de verkeerde interface of in de verkeerde richting.
- Een interface krijgt geen `no shutdown`, waardoor hij niet actief wordt.
- Vergeten dat een access-list met een impliciete deny eindigt. Zodra `DMZ-NAAR-INSIDE` aan de DMZ-interface hangt, vervalt daar de standaardtoegang naar lagere niveaus: ook verkeer van de DMZ naar outside wordt geweigerd, tenzij je het toestaat. Zet bij een ruime permit naar buiten altijd eerst een deny naar de interne netwerken.

## Controle achteraf

Test met een TCP-verbinding vanaf een host op inside naar outside en vanaf 10.10.2.10 naar 10.10.1.20. Het eerste moet werken, het tweede alleen op poort 443. Gebruik hiervoor geen ping: ICMP-antwoorden komen standaard niet vanzelf terug door een ASA.

---
id: cisco-9800-lokale-webauth-gasten
title: Lokale web-authenticatie voor gasten op de Catalyst 9800 zonder ISE
category: cisco
subcategory: Wireless
description: Toont hoe je een gast-WLAN met een webportaal van de controller zelf en lokale gastaccounts inricht.
kind: procedure
platform: Cisco Catalyst 9800 draadloze controller met IOS XE
difficulty: gevorderd
tech: [Catalyst 9800, Local Web Authentication, WLAN, IOS XE, AAA]
tags: [gastennetwerk, webauth, lokale gebruikers, wlan, portaal]
wp: [B1-K3-W1, P2-K2-W2]
status: general
source: Cisco Catalyst 9800 Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gastnetwerk moet bezoekers toegang geven zonder dat ze het hoofdwachtwoord kennen. Met lokale web-authenticatie krijgt een gebruiker bij het verbinden een inlogpagina van de controller zelf te zien. De gastaccounts staan lokaal op de controller. Je hebt dan geen ISE nodig. Dit artikel beschrijft de bouwstenen en hoe je ze controleert.

## Bouwstenen

| Onderdeel | Functie |
| --- | --- |
| WLAN met web-authenticatie | Het gast-SSID waarop de inlogpagina wordt afgedwongen. |
| Parameter-map webauth (global) | Bepaalt het virtuele IP-adres waarnaar clients voor de inlogpagina worden omgeleid. |
| Lokale gastaccounts | De accounts die de controller zelf controleert. |
| AAA-methodelijsten | Zeggen dat inloggen lokaal gebeurt en niet via een externe server. |
| Policy-profiel en policy tag | Koppelen het WLAN aan een VLAN en aan de access points. |

## Configuratie

De regels hieronder tonen de kern en gaan ervan uit dat `aaa new-model`, de webserver van de controller en VLAN 30 voor gasten al werken. Controleer de syntaxis in de handleiding van jouw versie. Een nieuw WLAN staat standaard op WPA2 met 802.1X, daarom zet je die laag-2-beveiliging eerst uit.

```text
parameter-map type webauth global
 virtual-ip ipv4 192.0.2.1
!
aaa authentication login GAST-LOKAAL local
aaa authorization network default local
!
wlan GAST 10 GAST
 no security wpa
 no security wpa akm dot1x
 no security wpa wpa2
 no security wpa wpa2 ciphers aes
 security web-auth
 security web-auth authentication-list GAST-LOKAAL
 security web-auth parameter-map global
 no shutdown
!
wireless profile policy GAST-POLICY
 vlan 30
 no shutdown
!
wireless tag policy GAST-TAG
 wlan GAST policy GAST-POLICY
```

Maak het gastaccount aan in het gastgebruikersbeheer van de webinterface. Wijs daarna `GAST-TAG` toe aan de access points die het SSID moeten uitzenden.

> [!WAARSCHUWING]
> Een andere policy tag toewijzen laat een access point opnieuw verbinden en vervangt de WLAN's van de oude tag. Test dit op een lab-AP.

Het virtuele IP-adres `192.0.2.1` komt uit het documentatiebereik. Kies een adres dat nergens in je netwerk in gebruik is.

## Verificatie

```text
show wlan summary
show running-config | section parameter-map
show wireless tag policy detailed GAST-TAG
show wireless client summary
```

Verwacht resultaat: het WLAN `GAST` staat op status UP. Vóór het inloggen wacht de client op web-authenticatie (Webauth Pending), na het inloggen staat hij op Run.

## Veelgemaakte fouten

- Het SSID is niet zichtbaar, omdat de policy tag niet aan het access point is toegewezen.
- De client krijgt geen IP-adres. Controleer het VLAN in het policy-profiel en DHCP voor dat VLAN.
- Een gastaccount is niet aangemaakt, is verlopen of heeft het verkeerde wachtwoord.
- De AAA-methodelijst is niet aan het WLAN gekoppeld.

## Controle achteraf

Verbind een testapparaat met het gast-SSID, open een webpagina, log in met het gastaccount en controleer met `show wireless client summary` of de client de status Run heeft.

---
id: cisco-labverslag-schrijven
title: Een labverslag voor een Cisco-opdracht schrijven: configuratie, verificatie-uitvoer en conclusie
category: cisco
subcategory: Labopdrachten
description: Geeft een vaste opbouw en voorbeelden om aan te tonen dat een netwerkopdracht werkt.
kind: template
platform: Cisco IOS-labs (algemeen)
difficulty: beginner
tech: [Cisco IOS, labverslag, verificatie, topologie, adresplan]
tags: [labverslag, verificatie, conclusie, configuratie, opbouw]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Cisco Networking Academy CCNA-labrichtlijnen | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een labverslag laat zien dat je een netwerkopdracht hebt uitgevoerd én dat hij werkt. Een lijst met commando's is niet genoeg. De lezer moet kunnen naslaan wat je hebt ingesteld en wat je hebt gemeten. Dit artikel geeft een vaste opbouw en voorbeelden die je per opdracht kunt invullen.

## Opbouw

| Onderdeel | Inhoud |
| --- | --- |
| Doel | Eén of twee zinnen over wat de opdracht moet aantonen. |
| Topologie | Een tabel of korte beschrijving van de apparaten en verbindingen. |
| Adresplan | Per apparaat en interface het IP-adres, subnetmasker en het VLAN. |
| Configuratie | Per apparaat de relevante regels, zonder de hele running-config te kopiëren. |
| Verificatie | Per commando: wat je intypt, de uitvoer en wat je ziet. |
| Conclusie | Wat werkte, wat niet, en wat je ervan hebt geleerd. |

## Verificatie met uitvoer

Plak de uitvoer van een commando en benoem wat je ziet. Voorbeeld:

```text
show ip interface brief
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     10.0.12.1       YES manual up                    up
```

Zet er bijvoorbeeld onder: "Gi0/0 is up/up en heeft het adres uit het adresplan." Zo koppel je de uitvoer aan de eis.

## Veelgemaakte fouten

- Alleen commando's kopiëren zonder uitleg waarom ze nodig zijn.
- Een uitvoer plakken zonder te vertellen wat de lezer erin moet zien.
- De hele running-config in het verslag zetten. Neem alleen de regels op die bij de opdracht horen.
- Een conclusie schrijven die niet klopt met de uitvoer, bijvoorbeeld "werkt" terwijl de buur op een andere status staat.

## Controle achteraf

Lees het verslag na alsof je de opdracht niet kent. Kun je elke uitvoer koppelen aan een eis uit de opdracht en klopt de conclusie met wat je hebt gemeten? Dan is het verslag compleet.

---
id: cisco-troubleshootlab-storingen-inbouwen
title: Een troubleshootinglab ontwerpen: storingen inbouwen en laten oplossen door een medestudent
category: cisco
subcategory: Labopdrachten
description: Beschrijft hoe je realistische fouten per OSI-laag inbouwt, documenteert en beoordeelt.
kind: troubleshooting
platform: Cisco IOS-routers en -switches (lab)
difficulty: gevorderd
tech: [Cisco IOS, troubleshooting, OSI-model, ACL, VLAN]
tags: [troubleshooting, osi-lagen, storingen, lab, beoordeling]
wp: [B1-K3-W2, P2-K2-W1]
status: general
source: Cisco Networking Academy CCNA-labrichtlijnen | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een troubleshootinglab werkt pas als de fouten realistisch zijn en de oplosser er iets van leert. Je bouwt de storingen zelf in, documenteert ze apart en laat een medestudent ze zoeken. Dit artikel beschrijft hoe je fouten per OSI-laag kiest, hoe je ze inbouwt en hoe je de oplossing beoordeelt.

## Storingen per laag

| Laag | Voorbeeldstoring | Ingebouwd met | Gevonden met |
| --- | --- | --- | --- |
| 1 (fysiek) | Interface is uitgeschakeld | `shutdown` op de interface | `show ip interface brief` |
| 2 (verbinding) | Poort in het verkeerde VLAN | `switchport access vlan 30` | `show vlan brief`, `show interfaces status` |
| 3 (netwerk) | Verkeerde default route | `ip route 0.0.0.0 0.0.0.0 <verkeerd-adres>` | `show ip route` |
| 4 (transport) | Verkeer naar poort 80 wordt geweigerd | Een ACL met `deny tcp any any eq www` | `show access-lists`, `telnet <server-ip> 80` (een ping toont deze fout niet) |

Bouw per lab maximaal twee storingen in, en pas ze op verschillende lagen toe. Zo leert de oplosser de volgorde van controleren.

## Een ACL-storing inbouwen

```text
ip access-list extended BLOKKEER-WEB
 deny tcp any any eq www
 permit ip any any
!
interface GigabitEthernet0/1
 ip access-group BLOKKEER-WEB in
```

De regel `permit ip any any` is nodig, anders blokkeert de ACL al het verkeer en wordt de storing te grof. Controleer met `show access-lists BLOKKEER-WEB` of de tellers oplopen.

> [!WAARSCHUWING]
> Bouw storingen alleen op lab-apparaten in, nooit op productieapparatuur.

## Documentatie

Schrijf per storing op: de symptomen, het gewenste resultaat en de exacte stappen om de fout in te bouwen. Bewaar dat in een apart document dat de oplosser niet ziet.

## Beoordelen

Beoordeel de oplossing op drie punten: is de storing gevonden, is de oorzaak onderbouwd met commando-uitvoer, en is de configuratie na de fix weer correct. Geef een tijdslimiet en noteer hoeveel stappen nodig waren.

## Veelgemaakte fouten

- De storing weggeven, bijvoorbeeld met een ACL-naam of interfacebeschrijving die de fout noemt (zoals `BLOKKEER-WEB`). Kies in het echte lab een neutrale naam.
- Storingen die alleen met een hint van de maker te vinden zijn.
- Twee storingen op dezelfde laag, waardoor de oorzaak niet meer te onderscheiden is.
- Geen oplossing in het document. Zonder referentie kun je de beoordeling niet onderbouwen.

## Controle achteraf

Laat de oplosser het lab na afloop herstellen naar de beginsituatie en controleer met de verificatiecommando's dat alle storingen weg zijn.

---
id: cisco-labsjabloon-vestiging-eigrp-hsrp-pat
title: CCNA-labsjabloon: hoofdkantoor en vestiging met EIGRP, HSRP, DHCP-relay en PAT
category: cisco
subcategory: Labopdrachten
description: Integratielab waarin routing, gatewayredundantie, adresuitgifte en internettoegang samen worden ingericht en getest.
kind: template
platform: Cisco IOS XE-routers en -switches (CCNA-lab)
difficulty: gevorderd
tech: [EIGRP, HSRP, DHCP relay, PAT, IOS XE]
tags: [eigrp, hsrp, dhcp-relay, pat, integratielab]
wp: [B1-K3-W2, P2-K2-W2]
status: general
source: Cisco Networking Academy CCNA-labrichtlijnen | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Dit integratielab zet verschillende onderdelen van CCNA samen: routing tussen twee vestigingen, een redundante gateway, adresuitgifte via een centrale DHCP-server en internettoegang met PAT. Je richt het in, test het en breekt daarna bewust één onderdeel om de redundantie te controleren.

## Adresplan

| Apparaat | Interface | Adres | Functie |
| --- | --- | --- | --- |
| R1 (hoofdkantoor) | Gi0/0 | 198.51.100.2/30 | Naar de provider-router in je lab (198.51.100.1) |
| R1 | Gi0/1 | 10.1.10.2/24 | LAN hoofdkantoor, HSRP-actief |
| R1 | Gi0/2 | 10.255.0.1/30 | WAN naar de vestiging |
| R1 | Gi0/3 | 10.255.0.5/30 | Transitlink naar R2 |
| R1 | Gi0/4 | 10.1.50.1/24 | Server-LAN |
| R2 (hoofdkantoor) | Gi0/1 | 10.1.10.3/24 | LAN hoofdkantoor, HSRP-standby |
| R2 | Gi0/2 | 10.255.0.6/30 | Transitlink naar R1 |
| R3 (vestiging) | Gi0/0 | 10.2.10.1/24 | LAN vestiging |
| R3 | Gi0/1 | 10.255.0.2/30 | WAN naar R1 |
| DHCP-server | | 10.1.50.10/24 | Adresuitgifte voor alle LAN's, gateway 10.1.50.1 |

Het virtuele HSRP-adres voor het hoofdkantoor is 10.1.10.1. De transitlink is nodig: zonder die link kan R2 het verkeer niet naar R1 sturen als de LAN-interface van R1 uitvalt.

## Configuratie R1

Op R2 gebruik je dezelfde HSRP-, helper- en EIGRP-opbouw met zijn eigen adressen, een eigen router-ID en de standaardprioriteit 100, zonder NAT. Geef alle gebruikte interfaces `no shutdown`.

```text
interface GigabitEthernet0/0
 ip address 198.51.100.2 255.255.255.252
 ip nat outside
 no shutdown
!
interface GigabitEthernet0/1
 ip address 10.1.10.2 255.255.255.0
 standby 1 ip 10.1.10.1
 standby 1 priority 110
 standby 1 preempt
 ip helper-address 10.1.50.10
 ip nat inside
 no shutdown
!
interface GigabitEthernet0/2
 ip address 10.255.0.1 255.255.255.252
 ip nat inside
 no shutdown
!
interface GigabitEthernet0/3
 ip address 10.255.0.5 255.255.255.252
 ip nat inside
 no shutdown
!
interface GigabitEthernet0/4
 ip address 10.1.50.1 255.255.255.0
 ip nat inside
 no shutdown
!
access-list 10 permit 10.0.0.0 0.255.255.255
ip nat inside source list 10 interface GigabitEthernet0/0 overload
ip route 0.0.0.0 0.0.0.0 198.51.100.1
!
router eigrp 100
 eigrp router-id 1.1.1.1
 network 10.0.0.0
 redistribute static
 no auto-summary
```

`redistribute static` geeft de default route door aan R2 en R3. R3 krijgt dezelfde EIGRP-opbouw (met een eigen router-ID) en `ip helper-address 10.1.50.10` op zijn LAN-interface. Maak op de DHCP-server per LAN een scope met de juiste default gateway: 10.1.10.1 en 10.2.10.1.

## Verificatie

```text
show ip eigrp neighbors
show standby brief
show ip route eigrp
show ip nat translations
```

Verwacht resultaat: R1 ziet R2 en R3 als EIGRP-buren. `show standby brief` toont R1 als Active en R2 als Standby. Na een ping vanaf een client naar 198.51.100.1 verschijnen er vertalingen in `show ip nat translations`. Een ping vanaf R1 zelf is hiervoor geen goede test.

## Veelgemaakte fouten

- Het EIGRP-autonomous-system-nummer verschilt tussen de routers, waardoor er geen buren ontstaan.
- Het HSRP-virtuele adres ligt in een ander subnet dan de interfaceadressen.
- `ip nat inside` of `ip nat outside` ontbreekt op een interface.
- De `ip helper-address` staat op de WAN-interface in plaats van op het LAN waar de clients zitten.

## Controle achteraf

Zet Gi0/1 op R1 tijdelijk uit met `shutdown`. Controleer op R2 met `show standby brief` of R2 nu Active is en of clients nog internet hebben. Zet daarna de interface weer aan. Door de `preempt`-instelling neemt R1 de rol weer over.

---
id: cisco-tcp-poort-testen-telnet
title: TCP-poorten testen vanaf een Cisco-router met telnet naar een poortnummer
category: cisco
subcategory: Troubleshooting
description: Toont hoe je vanaf IOS controleert of een dienst zoals HTTP of SMTP bereikbaar is, met een bronadres naar keuze.
kind: command
platform: Cisco IOS en IOS XE-routers
difficulty: beginner
tech: [Cisco IOS, telnet, TCP, poortnummers, source-interface]
tags: [tcp, poort, telnet, http, smtp]
wp: [B1-K3-W1, P2-K2-W1]
status: general
source: Cisco IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Ligt een dienst op een server plat, of blokkeert een firewall de poort? Met de telnet-client van IOS kun je zonder extra software controleren of een TCP-poort open is. Dit artikel laat zien hoe je HTTP en SMTP test, hoe je een bronadres kiest en hoe je de uitvoer leest. Gebruik dit alleen op systemen van jezelf of van je lab.

## Basisgebruik

```text
telnet 192.0.2.10 80
```

Na `Open` kun je bij HTTP een verzoek typen: `GET / HTTP/1.0`, gevolgd door tweemaal Enter. Zie je een antwoord met een statusregel, dan antwoordt de webserver zelf.

| Uitvoer | Betekenis |
| --- | --- |
| `Open` | De poort is open. Er luistert een dienst op die verbindingen aanneemt. |
| `% Connection refused by remote host` | Het doel is bereikbaar, maar er luistert niets op die poort. |
| `% Connection timed out; remote host not responding` | Er komt geen antwoord. Vaak een firewall, een ACL of een routeprobleem. |

## Een bronadres kiezen

Met `/source-interface` bepaal je welk IP-adres van de router als bron wordt gebruikt. Dat is handig als een firewall alleen verkeer van een bepaald netwerk doorlaat.

```text
telnet 192.0.2.10 80 /source-interface GigabitEthernet0/1
```

## SMTP testen

Een mailserver luistert op poort 25. Na een geslaagde verbinding meldt de server zich met een regel die met `220` begint.

```text
telnet 192.0.2.25 25
```

Typ daarna `QUIT` om de sessie netjes af te sluiten.

## Verbinding verbreken

Druk op Ctrl+Shift+6, laat die toetsen los en druk daarna op `x`. Daarmee keer je terug naar de prompt van de router, maar de sessie blijft nog open. Bekijk het nummer met `show sessions` en sluit de sessie af.

```text
show sessions
disconnect 1
```

Vervang `1` door het nummer uit `show sessions`.

## Veelgemaakte fouten

- De verkeerde poort testen. Voor HTTPS is dat 443, niet 80.
- `Open` verwarren met een werkende dienst. De test bewijst alleen dat de TCP-verbinding tot stand komt, niet dat de dienst correct antwoordt.
- Een bronadres kiezen van een interface zonder route naar het doel.
- Een firewallregel die alleen verkeer van de oorspronkelijke bron toestaat, terwijl je een ander bronadres gebruikt.

## Controle achteraf

Test één poort die je weet open te hebben en één die je weet dicht te hebben. Als de twee uitkomsten verschillen zoals verwacht, werkt je test.
