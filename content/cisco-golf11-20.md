---
id: cisco-catalyst-center-discovery-inventory
title: Apparaten toevoegen in Cisco Catalyst Center: discovery, inventory en sitehierarchie
category: cisco
subcategory: catalyst center
description: Bestaande netwerkapparaten ontdekken, in de inventory opnemen en koppelen aan gebouwen en verdiepingen.
kind: procedure
platform: Cisco Catalyst Center / IOS XE
difficulty: gemiddeld
tech: [Catalyst Center, IOS XE, SNMP, SSH]
tags: [catalyst center, discovery, inventory, site hierarchy, credentials]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Cisco Catalyst Center User Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Catalyst Center (voorheen DNA Center) kan een apparaat pas beheren als het in de inventory staat. Je richt daarvoor de locaties in, legt inloggegevens vast, laat de apparaten ontdekken en wijst ze aan een site toe. Menupaden verschillen iets per versie.

## Voorbereiding op het apparaat

```cisco
username netadmin privilege 15 secret <wachtwoord>
ip domain name voorbeeld.local
crypto key generate rsa modulus 2048
ip ssh version 2
line vty 0 15
 login local
 transport input ssh
snmp-server group NMS v3 priv
snmp-server user ccsnmp NMS v3 auth sha <wachtwoord> priv aes 128 <wachtwoord>
netconf-yang
```

## Stappen

1. Bouw onder Design > Network Hierarchy de structuur op: area, daaronder building, daaronder floor.
2. Leg onder Design > Network Settings > Device Credentials de CLI- en SNMP-gegevens vast.
3. Open Tools > Discovery en maak een nieuwe taak.
4. Kies de methode en de credentials en start de taak.
5. Controleer de resultaten in de inventory onder Provision.
6. Selecteer de apparaten en kies de actie om ze aan een site toe te wijzen.

## Discoverymethoden

| Methode | Werking | Wanneer |
|---|---|---|
| CDP | Vanaf een startapparaat de buren volgen | Netwerk met Cisco-apparatuur en CDP aan |
| LLDP | Buren volgen via LLDP | Als LLDP actief is |
| IP-bereik | Elk adres in een bereik proberen | Bekende managementsubnetten |

Beperk bij CDP en LLDP het aantal hops, anders loopt de taak verder dan bedoeld. Gebruik bij voorkeur de loopback als managementadres: dat blijft bereikbaar als een fysieke poort uitvalt.

## Veelvoorkomende problemen

| Verschijnsel | Controleer |
|---|---|
| Apparaat onbereikbaar | Routering, ACL op de vty-lijnen, firewall tussen server en apparaat |
| Aanmelden mislukt | CLI-gebruiker en wachtwoord in de gekozen credential |
| SNMP-fout | Gebruiker, authenticatie- en encryptieprotocol moeten exact overeenkomen |
| Gedeeltelijke verzameling | Details bij het apparaat, vaak NETCONF of rechten |

Bij het toewijzen aan een site kan Catalyst Center configuratie voor telemetrie naar het apparaat sturen. Plan dit daarom binnen een wijziging.

## Controle achteraf

- Elk apparaat staat als bereikbaar en beheerd in de inventory.
- Hostnaam, serienummer en softwareversie komen overeen met `show version`.
- Elk apparaat hangt aan het juiste gebouw en de juiste verdieping.
- Niet ontdekte adressen zijn verklaard of opnieuw geprobeerd.
---
id: cisco-smart-account-virtual-accounts-cssm
title: Cisco Smart Account en Virtual Accounts in Smart Software Manager
category: cisco
subcategory: licenties
description: Licenties in een Smart Account indelen, verplaatsen en toewijzen via Virtual Accounts.
kind: concept
platform: Cisco Smart Software Manager / IOS XE
difficulty: beginner
tech: [Smart Software Manager, Smart Licensing, IOS XE]
tags: [cisco, smart account, virtual account, cssm, licenties]
wp: [B1-K2-W1, B1-K1-W3]
status: general
source: Cisco Smart Software Manager | https://software.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Cisco Smart Software Manager (CSSM) is het portaal waarin je ziet welke licenties een organisatie bezit en welke apparaten ze gebruiken. Een goede indeling voorkomt dat licenties zoekraken of bij de verkeerde afdeling worden verbruikt.

## Opbouw

| Onderdeel | Betekenis |
|---|---|
| Smart Account | De overkoepelende account van de organisatie, gekoppeld aan het bedrijfsdomein |
| Virtual Account | Onderverdeling, bijvoorbeeld per locatie, afdeling of klant |
| License | Gekocht recht, met aantal en eventueel einddatum |
| Product Instance | Geregistreerd of rapporterend apparaat |

Een licentie en een apparaat zitten altijd in precies één Virtual Account. Verbruik wordt verrekend met de voorraad van die Virtual Account.

## Rollen

- Smart Account Administrator beheert de hele account, inclusief gebruikers en Virtual Accounts.
- Virtual Account Administrator beheert alleen de toegewezen Virtual Accounts.
- User-rollen werken binnen hun bereik, met minder beheerrechten.

Geef minimaal twee personen de beheerdersrol, op een persoonlijk account en niet op een gedeelde aanmelding.

## Licenties verplaatsen

1. Open Smart Software Licensing op software.cisco.com.
2. Ga naar Inventory en kies de bron-Virtual Account.
3. Open het tabblad Licenses.
4. Kies bij de licentie de actie Transfer.
5. Kies de doel-Virtual Account en het aantal.

Apparaten verplaats je op vergelijkbare wijze vanuit het tabblad Product Instances. Verplaats licenties en apparaten samen, anders ontstaat in de ene account een tekort en in de andere een overschot.

## Koppeling met apparaten

Bij Smart Licensing Using Policy kan een switch of router direct met CSSM communiceren na het installeren van een trusttoken. Het token maak je aan in de gewenste Virtual Account.

```cisco
license smart trust idtoken <token> all
```

```cisco safe
show license summary
show license status
show license usage
```

Behandel een token als een geheim: wie het heeft, kan apparaten aan jouw account koppelen.

## Controle achteraf

- Elk apparaat staat in de bedoelde Virtual Account.
- Per Virtual Account is er geen tekort aan licenties.
- Aflopende licenties staan met datum in de beheerplanning.
- Vertrokken medewerkers hebben geen rol meer op de Smart Account.
---
id: cisco-rep-resilient-ethernet-ring
title: Resilient Ethernet Protocol (REP): ringtopologieen op Cisco Industrial Ethernet-switches
category: cisco
subcategory: switching
description: REP inrichten zodat een switchring snel herstelt zonder afhankelijk te zijn van Spanning Tree.
kind: procedure
platform: Cisco Industrial Ethernet / IOS XE
difficulty: gevorderd
tech: [Cisco IOS XE, REP, Industrial Ethernet]
tags: [cisco, rep, ring, redundantie, industrial ethernet]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: Cisco REP Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

REP is een Cisco-protocol voor ketens en ringen van switches, veel gebruikt in fabrieken en langs infrastructuur. Eén poort in het segment blokkeert. Valt ergens een link uit, dan gaat die poort open en loopt het verkeer de andere kant om, doorgaans ruim binnen een seconde.

## Begrippen

| Begrip | Betekenis |
|---|---|
| Segment | Keten van poorten met hetzelfde segmentnummer |
| Edge port | Uiteinde van het segment; er zijn er twee |
| Primary edge | Edge port die preemption en VLAN-load-balancing aanstuurt |
| Alternate port | De blokkerende poort |

Elke switch heeft maximaal twee poorten in hetzelfde segment. Spanning Tree draait niet op REP-poorten, dus een fout in de opbouw kan een lus of onderbreking geven.

## Configuratie

Werk bij voorkeur via de console: een poort die net in REP is opgenomen kan blokkeren, waardoor je beheerverbinding wegvalt.

Primary edge op de eerste switch:

```cisco
interface GigabitEthernet1/1
 switchport mode trunk
 rep segment 1 edge primary
 rep preempt delay 60
```

Gewone segmentpoorten op de tussenliggende switches:

```cisco
interface range GigabitEthernet1/1 - 2
 switchport mode trunk
 rep segment 1
```

Tweede edge aan het andere uiteinde:

```cisco
interface GigabitEthernet1/2
 switchport mode trunk
 rep segment 1 edge
```

De poortnamen verschillen per model.

## Preemption

Na herstel van een link keert REP niet vanzelf terug naar de voorkeurssituatie, tenzij je `rep preempt delay` instelt. Handmatig kan vanaf de switch met de primary edge:

```cisco
rep preempt segment 1
```

Dit geeft een korte herconvergentie, dus doe het op een rustig moment.

## Verifiëren

```cisco safe
show rep topology
show rep topology segment 1
show interfaces rep detail
```

## Controle achteraf

- Het topologie-overzicht toont beide edge ports en alle tussenliggende switches.
- Precies één poort staat als alternate (zonder VLAN-load-balancing).
- Een test waarbij je één link losmaakt laat het verkeer doorlopen.
- Na herstel is de situatie zoals ontworpen en is de configuratie opgeslagen.
---
id: cisco-show-ip-interface-detail-lezen
title: show ip interface lezen op Cisco IOS: ACL's, helper-adressen en ICMP-instellingen per interface
category: cisco
subcategory: troubleshooting
description: De uitgebreide show ip interface-uitvoer lezen en gebruiken bij storingen.
kind: reference
platform: Cisco IOS / IOS XE
difficulty: beginner
tech: [Cisco IOS, IOS XE, IPv4]
tags: [cisco, show ip interface, acl, helper-address, icmp]
wp: [B1-K2-W2, B1-K1-W3]
status: general
source: Cisco IOS Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

`show ip interface brief` toont alleen adres en status. De uitgebreide vorm laat zien wat er op laag 3 met pakketten op een interface gebeurt: welke ACL actief is, waar DHCP-verzoeken heen gaan en of de router ICMP-meldingen verstuurt.

## Opvragen

```cisco safe
show ip interface GigabitEthernet0/0/1
show ip interface vlan 10
show ip interface | include line protocol|access list|Helper
```

## Belangrijke regels

| Regel in de uitvoer | Betekenis | Bij welke storing |
|---|---|---|
| `... is up, line protocol is up` | Fysieke laag en protocol | Geen verbinding |
| `Internet address is ...` | Adres en prefix | Verkeerd subnet of masker |
| `MTU is ...` | Maximale IP-pakketgrootte | Grote pakketten komen niet aan |
| `Helper address is ...` | Doel van doorgestuurde DHCP-verzoeken | Clients krijgen 169.254-adres |
| `Outgoing access list is ...` | ACL op uitgaand verkeer | Antwoorden verdwijnen |
| `Inbound access list is ...` | ACL op binnenkomend verkeer | Verkeer komt niet verder |
| `Proxy ARP is ...` | Router antwoordt op ARP voor anderen | Verborgen foute gateway of masker |
| `ICMP redirects are ...` | Router meldt een betere gateway | Onverwacht pad op een LAN |
| `ICMP unreachables are ...` | Router meldt onbereikbaarheid | Traceroute of ping zonder melding |

Staat er `access list is not set`, dan filtert de interface in die richting niet met een gewone toegangsgroep. Andere functies, zoals zone-based firewall, kunnen nog steeds filteren.

## Gebruik bij storingen

Krijgen clients in VLAN 10 geen adres, controleer dan het helper-adres op de SVI van dat VLAN:

```cisco
interface vlan 10
 ip helper-address 10.0.50.10
```

Werkt verkeer maar in één richting, noteer dan beide ACL-regels van elke interface op het pad, heen en terug. Bekijk daarna de tellers met `show access-lists`.

Op interfaces richting onvertrouwde netwerken schakel je vaak overbodig gedrag uit:

```cisco
interface GigabitEthernet0/0/0
 no ip redirects
 no ip proxy-arp
```

## Controle achteraf

- De juiste ACL staat op de bedoelde interface en richting.
- Het helper-adres wijst naar de huidige DHCP-server.
- Adres en masker komen overeen met het IP-plan.
- Na een wijziging is de uitvoer opnieuw bekeken en de configuratie opgeslagen.
---
id: cisco-show-ip-bgp-tabel-best-path
title: BGP-tabel lezen met show ip bgp: statuscodes en de keuze van het beste pad
category: cisco
subcategory: routing
description: De symbolen in de BGP-tabel en de volgorde van de best-path-keuze op Cisco IOS.
kind: reference
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, BGP]
tags: [cisco, bgp, show ip bgp, best path, statuscodes]
wp: [B1-K2-W2, B1-K1-W3]
status: general
source: Cisco BGP Best Path Selection Algorithm | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De BGP-tabel bevat alle ontvangen paden, de routingtabel alleen de gekozen routes. Door de tabel te lezen zie je waarom een pad wel of niet gebruikt wordt.

## Voorbeeld

```text
     Network          Next Hop        Metric LocPrf Weight Path
 *>  203.0.113.0      192.0.2.1            0             0 64501 i
 *                    198.51.100.1                       0 64502 64501 i
 r>i 10.20.0.0/16     10.0.0.2             0    100      0 i
```

```cisco safe
show ip bgp
show ip bgp 203.0.113.0
```

## Codes

| Code | Betekenis |
|---|---|
| `*` | Geldig pad |
| `>` | Beste pad |
| `i` vooraan | Geleerd via iBGP |
| `r` | RIB-failure: beste pad niet in de routingtabel geplaatst, vaak door een route met lagere administratieve afstand |
| `s` | Onderdrukt, bijvoorbeeld door samenvatting |
| `d` / `h` | Gedempt of historie door route flap dampening |

De letter achter het AS-pad is de origin: `i` (IGP), `e` (EGP) of `?` (incomplete, meestal door redistributie).

## Volgorde van best path

Een pad doet alleen mee als de next hop bereikbaar is. Daarna beslist de eerste regel die verschil maakt:

1. Hoogste weight (Cisco-eigen, alleen lokaal).
2. Hoogste local preference.
3. Lokaal gegenereerd boven geleerd.
4. Kortste AS-pad.
5. Laagste origin: IGP, dan EGP, dan incomplete.
6. Laagste MED, standaard alleen vergeleken bij hetzelfde buur-AS.
7. eBGP boven iBGP.
8. Laagste IGP-metric naar de next hop.
9. Bij twee eBGP-paden: het oudste pad.
10. Laagste router-ID.
11. Kortste cluster list.
12. Laagste buuradres.

Multipath kan meerdere gelijkwaardige paden in de routingtabel zetten.

## Veelvoorkomende valkuil

Een iBGP-pad zonder `>` heeft vaak een onbereikbare next hop. Controleer met `show ip route <next-hop>` en overweeg `next-hop-self` op de router die de eBGP-route doorgeeft.

## Controle achteraf

- Voor elk belangrijk prefix is bekend welke regel de keuze bepaalde.
- De next hop van elk beste pad staat in de routingtabel.
- Het gekozen pad komt overeen met het ontworpen beleid.
- Controleer met traceroute dat het verkeer die uitgang ook echt neemt.
---
id: cisco-hsrp-ipv6-configuratie
title: HSRP voor IPv6 op Cisco IOS: virtueel link-local-adres en router advertisements
category: cisco
subcategory: routing
description: Een redundante IPv6-gateway inrichten met HSRP versie 2 en de verschillen met IPv4.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, HSRP, IPv6]
tags: [cisco, hsrp, ipv6, link-local, router advertisement]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: Cisco First Hop Redundancy Protocols Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Twee routers delen een virtuele IPv6-gateway. De active router beantwoordt het verkeer, de standby neemt over bij uitval.

## Verschillen met IPv4

| Onderdeel | IPv6 |
|---|---|
| HSRP-versie | Versie 2 is verplicht |
| Virtueel adres | Link-local, afgeleid van het virtuele MAC of zelf gekozen |
| Gateway bij clients | Geleerd uit router advertisements, niet via DHCPv6 |
| Virtueel MAC | Bereik 0005.73a0.0000 tot en met 0005.73a0.0fff |
| Transport | Multicast FF02::66, UDP-poort 2029 |

De active router verstuurt de advertisements met het virtuele link-local-adres als bron. Clients hoeven niets aan te passen als de andere router overneemt.

## Configuratie

Router R1, bedoeld als active:

```cisco
ipv6 unicast-routing
interface GigabitEthernet0/0/1
 ipv6 address 2001:db8:10::2/64
 standby version 2
 standby 6 ipv6 autoconfig
 standby 6 priority 110
 standby 6 preempt
 no shutdown
```

Router R2:

```cisco
ipv6 unicast-routing
interface GigabitEthernet0/0/1
 ipv6 address 2001:db8:10::3/64
 standby version 2
 standby 6 ipv6 autoconfig
 standby 6 preempt
 no shutdown
```

Wil je zelf het adres kiezen, gebruik dan op beide routers `standby 6 ipv6 FE80::1`.

Draait op dezelfde interface ook HSRP voor IPv4, geef die groep dan een ander nummer. Let op: overschakelen naar versie 2 wijzigt het virtuele MAC van bestaande IPv4-groepen en geeft een korte onderbreking.

## Verifiëren

```cisco safe
show standby brief
show standby
show ipv6 interface GigabitEthernet0/0/1
```

Op een Windows-client:

```powershell
Get-NetRoute -AddressFamily IPv6 -DestinationPrefix "::/0"
```

## Controle achteraf

- Eén router is Active, de andere Standby.
- De default route van de client wijst naar het virtuele link-local-adres.
- Bij het uitschakelen van de active interface blijft een ping naar een ander netwerk na korte tijd doorlopen.
- Ook de uplink is bewaakt met tracking, als uitval daarvan een omschakeling moet geven.
---
id: cisco-jabber-cucm-softphone
title: Cisco Jabber: softphone en chat koppelen aan CUCM
category: cisco
subcategory: telefonie
description: Service discovery, softphoneregistratie en de CUCM-instellingen die Jabber nodig heeft.
kind: procedure
platform: Cisco Unified Communications Manager
difficulty: gemiddeld
tech: [Cisco Jabber, CUCM, DNS, SIP]
tags: [cisco, jabber, cucm, softphone, service discovery]
wp: [B1-K1-W2, B1-K2-W2]
status: general
source: Cisco Jabber Planning Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Jabber is een client voor chat, presence en bellen. De gebruiker vult een adres zoals naam@domein in, waarna Jabber via DNS zelf de juiste server zoekt.

## DNS-records voor service discovery

| SRV-record | Wijst naar | Publicatie |
|---|---|---|
| `_cisco-uds._tcp.<domein>` | CUCM, poort 8443 | Alleen intern |
| `_cuplogin._tcp.<domein>` | IM and Presence, poort 8443 | Alleen intern |
| `_collab-edge._tls.<domein>` | Expressway-E, poort 8443 | Extern, voor Mobile and Remote Access |

```powershell
Resolve-DnsName -Type SRV _cisco-uds._tcp.voorbeeld.nl
```

## Apparaattypen in CUCM

| Type | Platform |
|---|---|
| Cisco Unified Client Services Framework (CSF) | Windows en macOS |
| Cisco Dual Mode for iPhone (TCT) | iPhone |
| Cisco Dual Mode for Android (BOT) | Android-telefoon |
| Cisco Jabber for Tablet (TAB) | Tablets |

## Inrichten in CUCM

1. Maak onder User Management > User Settings > UC Service de benodigde diensten aan.
2. Bundel ze in een Service Profile.
3. Zet bij de eindgebruiker Home Cluster aan, en IM and Presence als chat nodig is.
4. Wijs het Service Profile toe.
5. Maak het telefoonapparaat van het juiste type aan, met een directory number.
6. Koppel het apparaat aan de gebruiker (Owner User ID en Controlled Devices).
7. Geef de gebruiker de groep Standard CCM End Users. Voor het bedienen van een bureautoestel is ook Standard CTI Enabled nodig.

## Storingen

| Verschijnsel | Controleer |
|---|---|
| Server niet gevonden | SRV-record en DNS-server van de client |
| Certificaatwaarschuwing | Certificaatketen en servernaam (FQDN) |
| Aanmelden lukt, bellen niet | CSF-apparaat bestaat en is gekoppeld; SIP-poorten 5060 of 5061 open |
| Intern werkt, extern niet | `_collab-edge` extern aanwezig en Expressway bereikbaar |

In Jabber voor Windows toont het verbindingsstatusvenster in het helpmenu welke diensten verbonden zijn.

## Controle achteraf

- De gebruiker logt in zonder serveradres te typen.
- Het softphone-apparaat staat in CUCM als geregistreerd.
- Een testgesprek heeft geluid in beide richtingen.
- Chat en aanwezigheidsstatus werken tussen twee gebruikers.
---
id: cisco-imc-cimc-ucs-c-series-beheer
title: Cisco IMC (CIMC): een standalone UCS C-series-server op afstand beheren
category: cisco
subcategory: datacenter
description: Met de CIMC de console, hardwarestatus, firmware en virtuele media van een UCS-rackserver beheren.
kind: procedure
platform: Cisco UCS C-series
difficulty: gemiddeld
tech: [Cisco IMC, UCS, KVM]
tags: [cisco, cimc, ucs, kvm, virtuele media]
wp: [B1-K2-W1, B1-K1-W2]
status: general
source: Cisco IMC Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De Cisco Integrated Management Controller is een aparte beheerprocessor op het moederbord. Hij werkt ook als de server uit staat, zolang er netvoeding is. Zo installeer en herstel je op afstand.

## Eerste instelling

1. Sluit monitor en toetsenbord aan en start de server.
2. Druk tijdens het opstarten op F8 voor de CIMC-configuratie.
3. Kies de NIC-modus, bij voorkeur Dedicated met een kabel op de managementpoort.
4. Stel IP-adres, masker, gateway en eventueel VLAN in.
5. Vervang het standaardwachtwoord door <wachtwoord> naar eigen beleid en sla op.

Plaats CIMC in een afgeschermd beheernetwerk en nooit direct aan internet.

## Webinterface

Open `https://<cimc-adres>` en meld je aan.

| Taak | Waar |
|---|---|
| Overzicht en gezondheid | Chassis, samenvatting |
| Foutmeldingen en logboek | Faults and Logs |
| Console op afstand | Knop Launch KVM |
| ISO koppelen | Virtual Media in de KVM, of een door CIMC gekoppeld volume via NFS, CIFS of HTTPS |
| Firmware van CIMC en BIOS | Admin, firmwarebeheer |

## CLI via SSH

```text
show chassis detail
show cimc detail
scope sel
show entries
```

## Firmware bijwerken

Voor een volledige update van alle onderdelen gebruik je de Host Upgrade Utility (HUU), een ISO die bij het servermodel hoort. Je koppelt die als virtuele media en start de server ervan op. De server is dan niet beschikbaar, dus plan een onderhoudsvenster, maak vooraf een back-up en lees de release notes.

## Waarschuwing

Acties als power off, power cycle en hard reset onderbreken het besturingssysteem zonder nette afsluiting en kunnen gegevensverlies geven. Controleer eerst serienaam en adres, en gebruik waar mogelijk een afsluiting via het besturingssysteem.

## Controle achteraf

- CIMC is bereikbaar vanaf het beheernetwerk en niet daarbuiten.
- Het standaardwachtwoord is vervangen.
- Er staan geen openstaande hardwarefouten.
- Virtuele media zijn ontkoppeld en de bootvolgorde klopt weer.
- Firmwareversies zijn genoteerd in de documentatie.
---
id: cisco-secure-malware-analytics-sandbox
title: Cisco Secure Malware Analytics: verdachte bestanden analyseren in een sandbox
category: cisco
subcategory: security
description: Hoe Malware Analytics bestanden dynamisch onderzoekt en wat de dreigingsscore betekent.
kind: concept
platform: Cisco Secure Malware Analytics (cloud of appliance)
difficulty: gemiddeld
tech: [Secure Malware Analytics, Secure Endpoint, Sandbox]
tags: [cisco, malware analytics, threat grid, sandbox, threat score]
wp: [B1-K2-W2, B1-K1-W1]
status: general
source: Cisco Secure Malware Analytics | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Secure Malware Analytics (voorheen Threat Grid) voert een verdacht bestand uit in een afgeschermde virtuele machine en legt vast wat het doet. Zo beoordeel je ook bestanden die nog niet als malware bekend zijn.

## Soorten analyse

| Analyse | Wat wordt bekeken |
|---|---|
| Statisch | Eigenschappen van het bestand zonder uitvoeren: type, hashes, structuur |
| Dynamisch | Gedrag bij uitvoeren: processen, bestanden, register, netwerkverkeer |

## Werkwijze

1. Bepaal eerst de hash en zoek of er al een rapport bestaat.
2. Dien anders het bestand of de URL in.
3. Kies de analyseomgeving en looptijd.
4. Markeer het monster als privé als het gevoelig kan zijn.
5. Lees het rapport en leg de beslissing vast in het incident.

```powershell
Get-FileHash -Algorithm SHA256 .\verdacht.bin
```

## Rapport lezen

De dreigingsscore loopt van 0 tot 100 en is gebaseerd op gedragsindicatoren, elk met een ernst en een betrouwbaarheid. Bekijk welke indicatoren de score veroorzaken, niet alleen het getal.

| Onderdeel | Vraag |
|---|---|
| Behavioral indicators | Welk gedrag is verdacht |
| Processen | Worden scripts of systeemtools gestart |
| Netwerk | Met welke domeinen en adressen is contact |
| Artefacten | Welke bestanden zijn aangemaakt |

Een lage score bewijst niet dat een bestand veilig is. Malware kan een sandbox herkennen, wachten op gebruikersinvoer of alleen op een bepaald systeem actief worden. Met de interactieve weergave (Glovebox) kun je zelf klikken in de virtuele machine.

## Koppelingen

Producten zoals Secure Endpoint, Secure Email, Secure Web Appliance en Secure Firewall kunnen bestanden automatisch aanbieden en het oordeel gebruiken om te blokkeren.

## Privacy

Een ingediend bestand kan persoonsgegevens of bedrijfsgeheimen bevatten. Controleer of uploaden is toegestaan, en kies privé of een appliance als gegevens niet gedeeld mogen worden.

## Controle achteraf

- Hash, score en belangrijkste indicatoren staan in het incident.
- Gevonden domeinen en adressen zijn in de logs nagezocht.
- Getroffen apparaten zijn geïsoleerd of vrijgegeven met onderbouwing.
- Het monster is niet op een gewone werkplek achtergebleven.
---
id: pt-network-controller-rest-api
title: Packet Tracer Network Controller: apparaten beheren en de REST API aanroepen
category: cisco
subcategory: packet tracer
description: De Network Controller in Packet Tracer instellen, apparaten ontdekken en via de API gegevens opvragen.
kind: procedure
platform: Cisco Packet Tracer 8.x
difficulty: gemiddeld
tech: [Packet Tracer, REST API, Python]
tags: [packet tracer, network controller, rest api, token, sdn]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: Cisco Networking Academy | https://www.netacad.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De Network Controller in Packet Tracer is een eenvoudige SDN-controller. Hij verzamelt gegevens van routers en switches en biedt die aan via een webpagina en een REST API. Namen van schermen kunnen per versie iets verschillen.

## Apparaten voorbereiden

Geef elk apparaat een bereikbaar beheeradres, laat CDP aanstaan en stel aanmelden in.

```cisco
username admin secret <wachtwoord>
enable secret <wachtwoord>
ip domain-name lab.local
crypto key generate rsa
line vty 0 4
 login local
 transport input ssh
```

## Controller instellen

1. Plaats de Network Controller, sluit hem aan en geef hem een IP-adres in hetzelfde bereikbare netwerk.
2. Open vanaf een pc in de simulatie de webbrowser naar het adres van de controller.
3. Maak bij het eerste bezoek een gebruiker aan en meld je aan.
4. Voeg de CLI-credentials van de apparaten toe.
5. Start een discovery of voeg apparaten handmatig toe.

## API vanaf de echte computer

Zet bij de controller onder Config de externe toegang aan en noteer de poort (vaak 58000). Packet Tracer moet open blijven.

Vraag eerst een ticket op:

```bash
curl -s -X POST http://localhost:58000/api/v1/ticket \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"<wachtwoord>"}'
```

Gebruik de waarde van `serviceTicket` als token:

```bash
curl -s http://localhost:58000/api/v1/network-device -H "X-Auth-Token: <ticket>"
curl -s http://localhost:58000/api/v1/host -H "X-Auth-Token: <ticket>"
```

| Resource | Geeft |
|---|---|
| `/api/v1/network-device` | Routers en switches met onder meer hostnaam en adres |
| `/api/v1/host` | Gevonden eindapparaten |

## Fouten

| Antwoord of gedrag | Oorzaak |
|---|---|
| Geen verbinding | Externe toegang uit of verkeerde poort |
| 401 | Ticket ontbreekt of is verlopen |
| Lege apparaatlijst | Discovery niet gelukt: adres of credentials controleren |

## Controle achteraf

- Alle verwachte apparaten verschijnen als bereikbaar in de controller.
- De API geeft dezelfde hostnamen en adressen als de CLI.
- Het wachtwoord staat niet in een gedeeld script of schermafdruk.
- Externe toegang is na de oefening weer uitgeschakeld.
