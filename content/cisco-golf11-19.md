---
id: cisco-tclsh-tcl-scripts-ios
title: De Tcl-shell op Cisco IOS (tclsh): scripts maken en veel adressen tegelijk pingen
category: cisco
subcategory: beheer en automatisering
description: Gebruik tclsh op IOS en IOS XE om met korte lussen reeksen pings of commando's uit te voeren en als script te bewaren.
kind: script
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Tcl]
tags: [tclsh, tcl, ping sweep, script, ios, connectiviteitstest]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een wijziging wil je snel weten of alle gateways, loopbacks en servers nog bereikbaar zijn. Met de ingebouwde Tcl-shell doe je dat in één keer in plaats van elk adres apart te pingen. Niet elk image ondersteunt Tcl; controleer of het commando `tclsh` bestaat.

## Interactief pingen

Start de shell vanuit privileged EXEC en plak een lus. De prompt verandert in `(tcl)#`.

```text
Router# tclsh
Router(tcl)# foreach adres {
10.0.0.1
10.0.10.1
10.0.20.1
192.168.50.10
} { ping $adres repeat 3 timeout 1 }
Router(tcl)# tclquit
```

Een aaneengesloten reeks maak je met een `for`-lus:

```text
for {set i 1} {$i <= 20} {incr i} { ping 192.168.10.$i repeat 1 timeout 1 }
```

## Als script bewaren

Schrijf het script vanuit tclsh naar flash en sluit het bestand netjes af:

```text
set f [open "flash:pingtest.tcl" w]
puts $f {
foreach adres {10.0.0.1 10.0.10.1 10.0.20.1} {
  set uitvoer [exec "ping $adres repeat 3 timeout 1"]
  if {[regexp {Success rate is ([0-9]+)} $uitvoer -> procent]} {
    puts "$adres : $procent procent"
  }
}
}
close $f
```

Uitvoeren doe je daarna vanuit privileged EXEC:

```text
Router# tclsh flash:pingtest.tcl
```

Een script dat je op je pc maakt, zet je met `copy scp: flash:` op het apparaat.

## Handige bouwstenen

| Opdracht | Functie |
|---|---|
| `exec "show ip route"` | EXEC-commando uitvoeren en uitvoer opvangen |
| `ios_config "interface Loopback0" "description beheer"` | Configuratieregels toepassen |
| `puts` | Tekst tonen |
| `tclquit` | Shell verlaten |

`ios_config` wijzigt de actieve configuratie direct, zonder bevestiging. Test een lus met configuratieregels eerst in een lab en draai alleen scripts waarvan je de inhoud kent.

## Controle achteraf

Controleer dat je weer op de gewone `#`-prompt staat, dat `dir flash:` het script toont en dat de uitkomsten kloppen met je IP-plan. Een eerste mislukte ping kan door ARP komen; herhaal die test voordat je een storing meldt.

---
id: cisco-catalyst-8000v-virtuele-router-cloud
title: Cisco Catalyst 8000V: een virtuele router in AWS, Azure of op een hypervisor
category: cisco
subcategory: routers en platformen
description: Wat de Catalyst 8000V is, waar je hem inzet en hoe interfaces, doorvoer en licenties werken.
kind: concept
platform: Cisco IOS XE
difficulty: gevorderd
tech: [Cisco IOS XE, Catalyst 8000V, Cloud]
tags: [catalyst 8000v, virtuele router, aws, azure, csr1000v, licenties]
wp: [B1-K1-W2, P2-K1-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De Catalyst 8000V is een router als virtuele machine met IOS XE, de opvolger van de CSR 1000V. Je gebruikt dezelfde CLI als op een fysieke router, maar CPU, geheugen en netwerkkaarten komen van de hypervisor of cloudprovider.

## Waar je hem inzet

| Omgeving | Typische rol |
|---|---|
| AWS, Azure, Google Cloud | VPN-eindpunt of SD-WAN-router in een virtueel netwerk |
| VMware ESXi of KVM | Virtuele WAN-router, route reflector, lab |
| Cisco NFVIS | Virtuele netwerkfunctie op een vestiging |

Hij draait in autonomous mode (klassieke IOS XE-configuratie) of in controller mode voor Catalyst SD-WAN.

## Interfaces

Elke virtuele netwerkkaart verschijnt als `GigabitEthernet1`, `GigabitEthernet2` enzovoort. Controleer na het toevoegen van een vNIC welke interface bij welk MAC-adres hoort:

```text
show platform software vnic-if interface-mapping
show ip interface brief
```

In de cloud is alleen een IOS XE-configuratie niet genoeg:

- AWS: schakel de source/destination check uit op de netwerkinterfaces die verkeer doorsturen.
- Azure: zet IP forwarding aan op de netwerkinterfaces.
- Pas de routetabellen van de subnetten aan zodat verkeer naar de router gaat.
- Controleer security groups voor SSH, IKE (UDP 500) en NAT-T (UDP 4500).

## Licenties en doorvoer

De 8000V wordt met een abonnement gelicentieerd, gekoppeld aan een doorvoerniveau en beheerd via Smart Licensing. Zonder ingesteld niveau is de doorvoer sterk begrensd.

```text
configure terminal
 license boot level network-advantage addon dna-advantage
 platform hardware throughput level MB 250
 end
write memory
```

Een gewijzigd licentieniveau wordt na een herstart actief; plan dat in. De toegestane waarden en niveaunamen verschillen per release, dus raadpleeg `?` en de release notes.

```text
show license summary
show platform hardware throughput level
```

## Aandachtspunten

Kies de instantiegrootte op basis van de gewenste doorvoer en functies zoals IPsec. Een te kleine instantie begrenst de prestaties, ook met een ruime licentie. Laat de console of seriële console van het platform beschikbaar voor herstel.

## Controle achteraf

Controleer dat alle interfaces up zijn, de routes in zowel de router als de cloudroutetabel kloppen, de licentiestatus geen fouten toont en een test van begin tot eind de verwachte doorvoer haalt.

---
id: cisco-srst-vestiging-telefonie-fallback
title: Cisco SRST: telefoons op een vestiging laten werken als CUCM onbereikbaar is
category: cisco
subcategory: telefonie
description: Hoe Survivable Remote Site Telephony de vestigingsrouter tijdelijk gesprekken laat afhandelen bij uitval van de WAN-verbinding.
kind: procedure
platform: Cisco IOS XE / Unified Communications Manager
difficulty: gevorderd
tech: [SRST, CUCM, Cisco IOS XE, VoIP]
tags: [srst, telefonie, cucm, fallback, vestiging, sip, sccp]
wp: [B1-K1-W3, P2-K1-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

IP-telefoons op een vestiging registreren bij een centrale Cisco Unified Communications Manager (CUCM). Valt de WAN-verbinding weg, dan registreren ze bij de lokale router met SRST. Intern bellen en bellen via een lokale buitenlijn blijven mogelijk, met minder functies. Voor SRST is een router met voice-ondersteuning en de juiste licentie nodig.

## In CUCM

1. Maak onder System > SRST een SRST-referentie met het IP-adres van de vestigingsrouter.
2. Koppel die referentie aan de Device Pool van de vestiging.
3. Reset de telefoons zodat ze de nieuwe gegevens ophalen.

## Router voor SIP-telefoons

```text
voice service voip
 allow-connections sip to sip
 sip
  registrar server
!
voice register global
 max-dn 48
 max-pool 24
!
voice register pool 1
 id network 10.20.30.0 mask 255.255.255.0
 dtmf-relay rtp-nte
 codec g711ulaw
```

## Router voor SCCP-telefoons

```text
call-manager-fallback
 ip source-address 10.20.30.1 port 2000
 max-ephones 24
 max-dn 48 dual-line
```

Kies de waarden voor `max-dn` en `max-pool` of `max-ephones` binnen de limiet van je licentie en platform.

## Buitenlijn en nummerplan

SRST regelt alleen de registratie. Voor externe gesprekken heeft de router eigen dial-peers naar de PSTN-trunk of PRI nodig. Controleer ook:

- verkorte interne nummers en inkomende nummers (vertaalregels);
- noodnummers, die via de lokale lijn moeten werken;
- de lijn zelf: een SIP-trunk die over dezelfde WAN loopt, valt mee uit.

## Testen

Test in een onderhoudsvenster door de verbinding tussen vestiging en CUCM tijdelijk te blokkeren. Zorg dat je de router dan nog lokaal of via out-of-band kunt bereiken.

```text
show call-manager-fallback
show ephone registered
show sip-ua status registrar
show dial-peer voice summary
```

De eerste twee horen bij SCCP, `show sip-ua status registrar` bij SIP.

## Controle achteraf

Controleer tijdens de test dat de telefoons registreren, intern en extern kunnen bellen en gebeld kunnen worden. Herstel daarna de verbinding en bevestig in CUCM dat alle telefoons weer centraal geregistreerd zijn.

---
id: cisco-ise-posture-compliance-controle
title: Posture assessment met Cisco ISE en Secure Client: apparaten controleren voor toegang
category: cisco
subcategory: security
description: Hoe ISE met posture-eisen controleert of een apparaat compliant is voordat het volledige netwerktoegang krijgt.
kind: concept
platform: Cisco ISE / IOS XE
difficulty: gevorderd
tech: [Cisco ISE, Secure Client, 802.1X, RADIUS]
tags: [posture, ise, secure client, compliance, nac, coa]
wp: [B1-K1-W2, P2-K2-W2]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Authenticatie zegt wie of wat verbindt, posture zegt of het apparaat in orde is. ISE laat een agent (de ISE Posture-module van Cisco Secure Client) controleren op bijvoorbeeld antimalware, patches, schijfversleuteling en firewall. Posture vraagt in ISE 3.x de Premier-licentie.

## Verloop

1. De gebruiker meldt zich aan via 802.1X of VPN.
2. De status is nog `Unknown`: ISE geeft beperkte toegang.
3. De agent controleert de eisen en meldt het resultaat.
4. ISE stuurt een Change of Authorization (CoA).
5. De sessie wordt opnieuw beoordeeld als `Compliant` of `NonCompliant`.

## Opbouw in ISE

Je werkt onder Work Centers > Posture.

| Onderdeel | Betekenis |
|---|---|
| Condition | Wat je meet, zoals een service, bestand of registerwaarde |
| Remediation | Hoe de gebruiker of agent het herstelt |
| Requirement | Condition plus herstelactie |
| Posture policy | Welke eisen voor welke groep en welk besturingssysteem gelden |
| Client provisioning | Welke agent en welk profiel het apparaat krijgt |

Een eis kun je Mandatory, Optional of Audit maken. Begin met Audit om de impact te meten zonder gebruikers te blokkeren.

## Autorisatieregels

Maak regels op `Session:PostureStatus`: Unknown en NonCompliant krijgen alleen DNS, DHCP, ISE en herstelservers; Compliant krijgt de normale toegang. Beperk dit met een downloadable ACL. Een redirect-ACL bepaalt alleen wat wordt omgeleid, niet wat is toegestaan.

## Switchvereisten

De switch moet CoA van ISE accepteren:

```text
aaa server radius dynamic-author
 client 10.10.1.20 server-key <wachtwoord>
```

Voor webomleiding is bovendien de HTTP-server van de switch nodig en een redirect-ACL met de naam die ISE meestuurt.

## Controleren

```text
show authentication sessions interface GigabitEthernet1/0/5 details
```

Kijk in ISE onder Operations > RADIUS > Live Logs welke autorisatieregel is geraakt. De posture-rapporten tonen welke eis is mislukt.

## Aandachtspunten

Apparaten zonder agent, zoals printers, mogen niet in de posturestroom vallen. Regel ze apart via profiling of MAB.

## Controle achteraf

Test met een compliant en een niet-compliant testapparaat: het eerste krijgt na CoA volledige toegang, het tweede kan alleen herstelbronnen bereiken.

---
id: cisco-meraki-mx-warm-spare-ha
title: Meraki MX warm spare: twee security appliances als redundant paar
category: cisco
subcategory: meraki
description: Werking en inrichting van high availability met een primaire en een spare Meraki MX.
kind: procedure
platform: Meraki MX
difficulty: gemiddeld
tech: [Meraki, MX, VRRP, High Availability]
tags: [meraki, warm spare, mx, vrrp, failover, redundantie]
wp: [B1-K1-W2, P2-K1-W1]
status: general
source: Cisco Meraki | https://documentation.meraki.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een enkele MX is een single point of failure. Met warm spare neemt een tweede MX het over als de primaire uitvalt. Het paar werkt actief/passief en bewaakt elkaar met VRRP-heartbeats over de LAN-kant.

## Voorwaarden

- Twee MX-apparaten van hetzelfde model.
- Voor de spare is in het gebruikelijke licentiemodel geen tweede MX-licentie nodig; controleer dit voor jouw licentievorm.
- Beide apparaten hebben eigen internettoegang naar het dashboard.
- De LAN-kanten zien elkaar op laag 2, meestal via de onderliggende switches.

## Uplinkadressen

| Keuze | Werking |
|---|---|
| MX uplink IPs | Elke MX gebruikt zijn eigen adres; bij failover verandert het publieke bronadres meestal |
| Virtual uplink IPs | Een gedeeld virtueel adres verhuist mee; vraagt per uplink extra adresruimte en een gedeeld segment aan de WAN-kant |

Virtuele adressen zijn handig als externe partijen op jouw publieke IP filteren.

## Inrichten

1. Controleer dat de nieuwe MX in de organisatie staat maar niet in een ander netwerk.
2. Sluit de WAN-poorten aan en geef zo nodig via de lokale statuspagina een statisch adres.
3. Ga naar Security & SD-WAN > Monitor > Appliance status.
4. Kies Configure warm spare, zet die aan en selecteer het serienummer van de spare.
5. Kies het type uplinkadres en sla op.
6. Sluit daarna de LAN-poorten van de spare aan, met dezelfde poortindeling als de primaire.

Let op lussen: houd spanning tree op de switches actief en verbind de VLAN's op beide MX-apparaten gelijk.

## Failover testen

Plan een onderhoudsvenster. Start vanaf een client een doorlopende ping en haal de stroom van de primaire MX los. Noteer hoe lang verkeer wegvalt en of VPN-tunnels terugkomen. Sluit de primaire weer aan; die neemt zijn rol terug.

## Beperkingen

Warm spare beschermt tegen uitval van een appliance, niet tegen een storing bij de provider. Gebruik daarvoor een tweede uplink bij een andere aanbieder.

## Controle achteraf

Het dashboard toont de primaire als actief en de spare als passief, beide online. De failovertest is geslaagd en vastgelegd in de documentatie, en de gebeurtenissen staan in Network-wide > Event log.

---
id: cisco-meraki-lokale-statuspagina-offline
title: Meraki-apparaat zonder dashboardverbinding: de lokale statuspagina gebruiken
category: cisco
subcategory: meraki
description: Los via de lokale statuspagina uplink-, IP- en verbindingsproblemen met de Meraki-cloud op.
kind: troubleshooting
platform: Meraki MX / MS / MR
difficulty: beginner
tech: [Meraki, DHCP, DNS]
tags: [meraki, lokale statuspagina, offline, uplink, statisch ip, setup.meraki.com]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco Meraki | https://documentation.meraki.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een apparaat dat de cloud niet bereikt, kun je niet via het dashboard configureren. De lokale statuspagina op het apparaat zelf laat zien waar het misgaat. Het apparaat blijft intussen meestal met de laatst ontvangen configuratie werken.

## Verbinden

| Apparaat | Zo bereik je de pagina |
|---|---|
| MX | Laptop op een LAN-poort, ga naar `setup.meraki.com` of `mx.meraki.com` |
| MS | Verbind met het netwerk van de switch, ga naar `switch.meraki.com` |
| MR | Verbind met een SSID van het access point, ga naar `ap.meraki.com` |

Je kunt ook het LAN-IP-adres van het apparaat in de browser intypen. De naam werkt alleen als het verkeer door of naar dat apparaat loopt.

## Inloggen

Voor instellingen wijzigen is aanmelding nodig. De standaardgegevens hangen af van de firmware (vaak het serienummer als gebruikersnaam). Eigen lokale gegevens stel je vooraf in onder Network-wide > Configure > General, bij de apparaatconfiguratie.

## Stappen

1. Bekijk de verbindingsstatus: link, IP-adres, gateway, DNS en cloudverbinding.
2. Geen link: controleer kabel, poort en modem.
3. Geen IP-adres: controleer DHCP, of stel onder de uplinkconfiguratie een statisch adres met masker, gateway en DNS in.
4. Controleer of de provider een VLAN-ID of PPPoE (MX) vraagt.
5. Wel IP maar geen cloud: controleer de upstream firewall.

## Firewall

Het apparaat bouwt zelf uitgaande verbindingen op, onder andere via UDP 7351 en TCP 443, en heeft DNS en NTP nodig. De actuele lijst voor jouw organisatie staat in het dashboard onder Help > Firewall info. Neem die over in plaats van een lijst uit het geheugen.

## Veelgemaakte fouten

- Direct een factory reset uitvoeren. Daarmee wis je ook het lokaal ingestelde statische IP-adres, waarna het apparaat verder van huis is.
- Het statische adres alleen lokaal aanpassen en niet documenteren.
- Een captive portal of SSL-inspectie tussen apparaat en cloud over het hoofd zien.

## Controle achteraf

De statuspagina toont een werkende cloudverbinding, het apparaat staat in het dashboard online (dit kan enkele minuten duren) en de gekozen IP-instellingen zijn vastgelegd.

---
id: cisco-meraki-z-serie-teleworker-gateway
title: Meraki Z-serie teleworker gateways voor thuiswerkers
category: cisco
subcategory: meraki
description: Wat een Meraki Z-apparaat doet en hoe het thuiswerkers via VPN met het bedrijfsnetwerk verbindt.
kind: concept
platform: Meraki Z-serie
difficulty: beginner
tech: [Meraki, Z-serie, Auto VPN]
tags: [meraki, teleworker, thuiswerken, z3, z4, vpn, split tunnel]
wp: [B1-K1-W3, P2-K1-W1]
status: general
source: Cisco Meraki | https://documentation.meraki.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Z-apparaat is een kleine cloudbeheerde gateway die achter de thuisrouter van een medewerker komt. Het biedt een apart bedraad en draadloos bedrijfsnetwerk en bouwt automatisch een VPN naar kantoor op. Op de laptop of telefoon is geen VPN-client nodig.

## Modellen en toepassing

De reeks bevat onder meer de Z3 en de nieuwere Z4 (Wi-Fi 6). Varianten met een C in de naam hebben een mobiele verbinding. Ze zijn bedoeld voor enkele apparaten, niet voor een volledig kantoor. Een passende licentie is vereist.

## VPN-keuzes

| Instelling | Gevolg |
|---|---|
| Spoke | Het Z-apparaat bouwt tunnels naar een of meer hubs |
| Split tunnel | Alleen bedrijfssubnetten gaan door de tunnel |
| Full tunnel | Ook internetverkeer loopt via de hub |

Split tunnel spaart bandbreedte; full tunnel past bij een eis dat alle verkeer centraal wordt gefilterd.

## Uitrol

1. Claim het apparaat in de organisatie en voeg het toe aan een teleworker-netwerk.
2. Geef het een uniek lokaal subnet dat niet botst met kantoor of andere thuiswerkers.
3. Stel onder Teleworker gateway > Configure > Site-to-site VPN de modus Spoke in, kies de hub en neem het lokale subnet op in de VPN.
4. Richt een beveiligde SSID in, bij voorkeur met 802.1X.
5. Stuur het apparaat op: de gebruiker sluit alleen stroom en de WAN-poort aan.

## Aandachtspunten

- Gebruikt het thuisnetwerk hetzelfde subnet als het Z-apparaat of kantoor, dan ontstaan routeringsproblemen.
- Strenge providerapparatuur kan de tunnel hinderen; controleer dan de NAT-traversalinstellingen op de hub.
- Beperk met VPN-firewallregels wat thuiswerkers mogen bereiken.
- Bij veel thuiswerkers houd je instellingen gelijk met een configuratiesjabloon.

## Voorbeeld

Voor 30 medewerkers krijgt elk apparaat een eigen /28 uit een gereserveerd blok. De MX op het hoofdkantoor is hub, alleen de server-subnetten gaan door de tunnel.

## Controle achteraf

Controleer op de VPN-statuspagina dat de tunnel actief is, test vanaf een thuisclient een interne server en een website, en bevestig dat het verkeer de gekozen split- of full-tunnelroute volgt.

---
id: cisco-meraki-configuratiesjablonen-tags
title: Meraki-configuratiesjablonen en netwerktags: veel vestigingen tegelijk beheren
category: cisco
subcategory: meraki
description: Rol met configuratiesjablonen en tags dezelfde instellingen uit over meerdere Meraki-netwerken.
kind: procedure
platform: Meraki Dashboard
difficulty: gemiddeld
tech: [Meraki, Dashboard API]
tags: [meraki, configuratiesjabloon, templates, netwerktags, vestigingen, binding]
wp: [B1-K1-W3, B1-K3-W1]
status: general
source: Cisco Meraki | https://documentation.meraki.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij tientallen vergelijkbare vestigingen wil je een wijziging niet per netwerk herhalen. Een configuratiesjabloon geeft gekoppelde netwerken dezelfde basisinstellingen. Tags helpen netwerken en apparaten te groeperen.

## Sjabloon of tag

| Middel | Doet wel | Doet niet |
|---|---|---|
| Configuratiesjabloon | Instellingen doorzetten naar gekoppelde netwerken | Elke plaatselijke afwijking toestaan |
| Netwerktag | Filteren, overzichten, rechten van beheerders per groep | Zelf configuratie uitrollen |
| AP-tag | Bepalen op welke access points een SSID wordt uitgezonden | Andere netwerken wijzigen |

## Sjabloon uitrollen

1. Ga naar Organization > Configuration templates.
2. Maak een sjabloon, leeg of als kopie van een goed ingericht netwerk.
3. Stel VLAN's, firewallregels, SSID's en switchprofielen in.
4. Kies per VLAN of het subnet in elke vestiging gelijk of uniek is. Met site-to-site VPN moeten subnetten uniek zijn.
5. Koppel eerst een testvestiging, controleer, en koppel daarna de rest in kleine groepen.

Waarschuwing: koppelen vervangt een groot deel van de bestaande netwerkconfiguratie. Leg vooraf vast wat er nu staat. Controleer bij ontkoppelen ook of je de instellingen behoudt.

## Taggen

Selecteer op het organisatie-overzicht de netwerken en voeg een tag toe, zoals `regio-noord` of `pilot`. Spreek een vaste naamgeving af, anders ontstaan dubbele varianten.

## Via de Dashboard API

Een netwerk koppelen kan ook met een script:

```bash
curl -X POST "https://api.meraki.com/api/v1/networks/<netwerk-id>/bind" \
  -H "Authorization: Bearer <api-sleutel>" \
  -H "Content-Type: application/json" \
  -d '{"configTemplateId": "<sjabloon-id>"}'
```

Bewaar de API-sleutel niet in het script of in versiebeheer.

## Aandachtspunten

Een fout in een sjabloon treft alle gekoppelde vestigingen tegelijk. Wijzig daarom buiten piektijd en houd plaatselijke afwijkingen beperkt en gedocumenteerd.

## Controle achteraf

Controleer bij enkele gekoppelde netwerken de VLAN's, SSID's en firewallregels, kijk of alle apparaten online zijn en loop de change log na op onbedoelde wijzigingen.

---
id: cisco-meraki-dashboard-beheerders-change-log
title: Meraki Dashboard-beheerders: rollen, rechten en de change log
category: cisco
subcategory: meraki
description: Ken beheerdersrollen toe op organisatie- en netwerkniveau en zoek wijzigingen terug in de change log.
kind: reference
platform: Meraki Dashboard
difficulty: beginner
tech: [Meraki, RBAC, SAML]
tags: [meraki, beheerders, rollen, change log, rechten, audit]
wp: [B1-K1-W3, P2-K2-W2]
status: general
source: Cisco Meraki | https://documentation.meraki.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Iedere beheerder krijgt een eigen account met alleen de rechten die nodig zijn. Daardoor kun je achteraf zien wie wat heeft aangepast.

## Rollen

| Niveau | Rol | Mogelijkheden |
|---|---|---|
| Organisatie | Full | Alles beheren, inclusief beheerders en licenties |
| Organisatie | Read-only | Alle netwerken bekijken, niets wijzigen |
| Netwerk | Full | Een toegewezen netwerk volledig beheren |
| Netwerk | Read-only | Het netwerk bekijken |
| Netwerk | Monitor-only | Alleen monitoringinformatie |
| Netwerk | Guest ambassador | Alleen gastgebruikers beheren |

Rechten kun je ook op netwerktags baseren. Iemand zonder organisatierechten ziet alleen de toegewezen netwerken.

## Beheerder toevoegen

1. Ga naar Organization > Administrators.
2. Voeg het e-mailadres en de naam toe.
3. Kies de organisatierol, of None met rechten per netwerk of tag.
4. Laat de gebruiker tweefactorauthenticatie instellen; dwing dit bij voorkeur voor de organisatie af.

Houd minimaal twee organisatiebeheerders met volledige rechten aan, zodat je niet buitengesloten raakt. Gedeelde accounts maken de logboeken waardeloos. Verwijder accounts direct bij vertrek. Bij SAML-aanmelding beheer je de rollen in het dashboard en de gebruikers bij de identity provider.

## Change log

Onder Organization > Change log zie je per wijziging onder meer tijdstip, beheerder, netwerk, pagina en de oude en nieuwe waarde. Filter op beheerder of netwerk rond het moment dat een storing begon. Aanmeldpogingen staan apart onder Organization > Login attempts.

Via de API haal je wijzigingen op voor eigen rapportage:

```bash
curl -s "https://api.meraki.com/api/v1/organizations/<organisatie-id>/configurationChanges" \
  -H "Authorization: Bearer <api-sleutel>"
```

De change log toont configuratiewijzigingen, geen netwerkgebeurtenissen zoals een poort die down gaat. Gebruik daarvoor Network-wide > Event log.

## Controle achteraf

Controleer periodiek de lijst met beheerders op oude accounts en te ruime rechten, bevestig dat tweefactorauthenticatie aanstaat en zoek na een wijziging na of die onder de juiste naam in de change log staat.

---
id: cisco-catalyst-center-template-hub
title: Configuratiesjablonen uitrollen met Template Hub in Cisco Catalyst Center
category: cisco
subcategory: catalyst center
description: Maak CLI-sjablonen met variabelen en rol ze via Catalyst Center uit naar switches en routers.
kind: template
platform: Cisco Catalyst Center
difficulty: gevorderd
tech: [Catalyst Center, Jinja2, Velocity, Cisco IOS XE]
tags: [catalyst center, template hub, jinja2, velocity, variabelen, provisioning]
wp: [B1-K1-W3, P2-K1-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In plaats van dezelfde regels op elk apparaat te typen, beschrijf je ze één keer met variabelen. Catalyst Center vult de waarden per apparaat in en pusht het resultaat. Je vindt de editor als Template Hub (bij nieuwere versies ook als CLI Templates onder Design); de menunaam verschilt per release.

## Sjabloon maken

1. Maak een project en daarin een sjabloon.
2. Kies softwaretype (zoals IOS XE) en de apparaatfamilies.
3. Kies de taal: Jinja2 of Velocity.
4. Voer configuratieregels in, zonder `configure terminal`.
5. Stel per variabele label, type en verplichting in.
6. Sla op en voer Commit uit; zonder commit kun je de nieuwste versie niet uitrollen.

Voorbeeld in Jinja2:

```text
vlan {{ vlan_id }}
 name {{ vlan_naam }}
!
{% for poort in poorten.split(',') %}
interface {{ poort }}
 switchport mode access
 switchport access vlan {{ vlan_id }}
 spanning-tree portfast
{% endfor %}
```

In Velocity schrijf je een variabele als `$vlan_id`. Commando's die in EXEC-modus horen, zet je tussen `#MODE_ENABLE` en `#MODE_END_ENABLE`.

## Uitrollen

| Moment | Koppeling |
|---|---|
| Onboarding (Day 0) | Via Plug and Play bij een nieuw apparaat |
| Day N | Via een network profile dat aan sites is gekoppeld |

1. Voeg het sjabloon toe aan een network profile onder Design.
2. Koppel het profiel aan de juiste site.
3. Provisioneer het apparaat vanuit de inventory.
4. Vul de variabelen in en bekijk de gegenereerde configuratie.
5. Rol nu of op een gepland moment uit.

## Aandachtspunten

Test met simulatie en daarna op één apparaat. Controleer de poortlijst: een uplink als access-poort instellen kan de verbinding met Catalyst Center verbreken. Een sjabloon verwijdert niet vanzelf oude configuratie; neem benodigde `no`-regels bewust op.

## Controle achteraf

Controleer in Catalyst Center de status van de taak en op het apparaat:

```text
show vlan brief
show interfaces status
show running-config | section interface
```

Bewaar de gebruikte sjabloonversie en waarden bij de wijzigingsregistratie.
