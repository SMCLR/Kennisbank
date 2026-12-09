---
id: ipsec-proposal-mismatch-fase1-fase2
title: IPsec-tunnel komt niet op: proposal mismatch in fase 1 of fase 2 oplossen
category: netwerken
subcategory: VPN
description: Een diagnosepad voor site-to-site IPsec-tunnels die niet opkomen doordat de instellingen aan beide kanten verschillen, met een vergelijkingstabel voor IKE-versie, encryptie, hash, DH-groep, levensduur en traffic selectors.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, VPN, IPsec, IKEv2]
tags: [ipsec, proposal-mismatch, ike, fase-1, fase-2, dh-groep, traffic-selector, no-proposal-chosen, site-to-site]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: IETF RFC 7296 | https://datatracker.ietf.org/doc/html/rfc7296 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een site-to-site VPN tussen twee verschillende merken firewalls werkend krijgen als de tunnel niet opkomt.

## Fase 1 of fase 2?

| Fase | Wat wordt afgesproken | Typische melding |
| --- | --- | --- |
| Fase 1 (IKE SA) | Identiteit, pre-shared key of certificaat, encryptie, hash, DH-groep | `NO_PROPOSAL_CHOSEN`, `AUTHENTICATION_FAILED` |
| Fase 2 (IPsec/Child SA) | Welke netwerken door de tunnel gaan, encryptie, PFS | `TS_UNACCEPTABLE`, `NO_PROPOSAL_CHOSEN` |

Komt fase 1 op maar fase 2 niet, dan is de sleutel goed en zit het verschil in de netwerken of de fase 2-instellingen.

## Vergelijkingsblad

Vul dit samen met de beheerder van de andere kant in:

| Instelling | Kant A | Kant B |
| --- | --- | --- |
| IKE-versie (v1/v2) | | |
| Peer-adressen en ID's | | |
| Fase 1: encryptie / integriteit / DH-groep | | |
| Fase 1: levensduur | | |
| Fase 2: encryptie / integriteit | | |
| Fase 2: PFS-groep | | |
| Lokale en externe netwerken | | |

Kant A's lokale netwerken moeten exact overeenkomen met kant B's externe netwerken, en omgekeerd. Bij IKEv1 moet ook het aantal subnetparen overeenkomen.

## Veelvoorkomende oorzaken

- Verschillende DH-groep of PFS aan één kant uit.
- Netwerken net anders opgegeven (een /24 tegenover een /16).
- NAT-apparaat tussen de peers zonder NAT-traversal (UDP 4500).
- Een verkeerde peer-ID (IP-adres tegenover hostnaam).

## Controle achteraf

- Beide fasen staan op *up*, en verkeer tussen de netwerken laat de tellers van de tunnel oplopen.
---
id: openvpn-verbinding-problemen-oplossen
title: OpenVPN-verbinding mislukt: TLS-fouten, certificaten en routes onderzoeken
category: netwerken
subcategory: VPN
description: Een diagnosepad voor OpenVPN-clients die geen verbinding krijgen of geen netwerken bereiken, met de betekenis van veelvoorkomende logmeldingen en controles voor poort, certificaten, tijd en routes.
kind: troubleshooting
platform: Windows, Linux
difficulty: gemiddeld
tech: [Netwerken, VPN, OpenVPN, TLS]
tags: [openvpn, tls-handshake-failed, certificaat, verb, routes, push-route, udp-1194, tijd, diagnose]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: OpenVPN-documentatie | https://openvpn.net/community-resources/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een OpenVPN-verbinding stap voor stap werkend krijgen.

## Stap 1: meer logregels

Zet in het clientprofiel tijdelijk `verb 4` en bekijk het log.

## Meldingen en betekenis

| Melding | Waarschijnlijke oorzaak |
| --- | --- |
| `TLS key negotiation failed to occur within 60 seconds` | Server niet bereikbaar: verkeerde poort, protocol (UDP/TCP) of een firewall |
| `certificate verify failed` | CA klopt niet, certificaat verlopen of ingetrokken |
| `certificate is not yet valid` | Klok van de client staat verkeerd |
| `AUTH_FAILED` | Verkeerde gebruikersnaam, wachtwoord of MFA |
| `Initialization Sequence Completed` | Verbinding staat; problemen daarna zitten in routes of DNS |

## Stap 2: bereikbaarheid

```powershell
Test-NetConnection vpn.example.nl -Port 1194
```

Let op: voor UDP zegt dit niets. Controleer dan in het log van de server of er pakketten binnenkomen.

## Stap 3: routes en DNS na verbinding

```powershell
route print
Get-DnsClientServerAddress
```

- Ontbreekt de route naar het interne netwerk? Dan pusht de server die niet (`push "route 10.0.0.0 255.0.0.0"`).
- Werkt een IP wel maar een naam niet? Dan wordt de DNS-server niet gepusht.

## Stap 4: terugweg

Kan de client de server bereiken maar niet de rest van het netwerk, dan kennen de interne apparaten de route terug naar het VPN-adresbereik niet. Voeg die route toe op de gateway, of gebruik NAT op de VPN-server.

## Controle achteraf

- Ping vanaf de client een interne server op IP-adres en op naam.
---
id: tailscale-zerotier-mesh-vpn-concept
title: Mesh-VPN's zoals Tailscale en ZeroTier: werking en zakelijke afwegingen
category: netwerken
subcategory: VPN
description: Legt uit hoe mesh-VPN's apparaten rechtstreeks met elkaar verbinden via NAT-traversal en een centrale coördinatieserver, wat dat oplevert ten opzichte van een klassieke VPN-server en waar je zakelijk op moet letten.
kind: concept
platform: Windows, Linux, macOS, mobiel
difficulty: gemiddeld
tech: [Netwerken, VPN, WireGuard]
tags: [tailscale, zerotier, mesh-vpn, nat-traversal, wireguard, coordinatieserver, relay, acl, overlay]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: WireGuard | https://www.wireguard.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Weten wanneer een mesh-VPN een goede keuze is en welke risico's je moet afwegen.

## Werking

- Elk apparaat krijgt een programma dat zich aanmeldt bij een **coördinatieserver**.
- De coördinatieserver deelt sleutels en adressen uit, maar het verkeer zelf gaat zoveel mogelijk **rechtstreeks** tussen de apparaten.
- Via NAT-traversal kunnen apparaten achter gewone routers elkaar bereiken zonder port forwarding.
- Lukt rechtstreeks verbinden niet, dan loopt het verkeer via een **relay**.

Tailscale gebruikt WireGuard voor de versleuteling. ZeroTier gebruikt een eigen protocol.

## Vergelijking met een klassieke VPN

| | Klassieke VPN-server | Mesh-VPN |
| --- | --- | --- |
| Verkeer | Alles via één server | Rechtstreeks tussen apparaten |
| Inrichting | Poort openzetten, server beheren | Agent installeren, aanmelden |
| Toegangsregels | Op de firewall | Centrale ACL's per gebruiker of apparaat |
| Afhankelijkheid | Eigen server | Dienst van de leverancier (of zelf gehoste variant) |

## Zakelijke afwegingen

- De coördinatie gebeurt meestal in de cloud van de leverancier: beoordeel de verwerkersovereenkomst en de locatie van gegevens.
- Koppel aanmelding aan de bestaande identiteitsprovider en eis MFA.
- Beperk met ACL's welke apparaten elkaar mogen bereiken; standaard "iedereen naar iedereen" is te ruim.
- Leg vast welke apparaten als router naar een heel subnet (subnet router of exit node) mogen optreden.

## Controle achteraf

- Controleer in de beheeromgeving welke verbindingen rechtstreeks zijn en welke via een relay lopen.
---
id: vpn-overlappende-subnetten-oplossen
title: VPN met overlappende subnetten: twee keer 192.168.1.0/24 koppelen
category: netwerken
subcategory: VPN
description: Legt uit waarom een VPN niet werkt als beide kanten hetzelfde adresbereik gebruiken, en welke oplossingen er zijn: omnummeren, NAT naar een tussennetwerk (NAT in de tunnel) of een kleiner deelbereik.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, VPN, NAT, IPv4]
tags: [overlappende-subnetten, vpn, nat, twice-nat, omnummeren, 192-168-1-0, thuiswerk, partnerkoppeling, ipsec]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: IETF RFC 1918 | https://datatracker.ietf.org/doc/html/rfc1918 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Twee netwerken met hetzelfde adresbereik toch met elkaar verbinden, of het probleem voorkomen.

## Waarom het misgaat

Een pc op kantoor A (192.168.1.0/24) wil 192.168.1.20 op locatie B bereiken. De pc ziet dat adres als **lokaal** en stuurt het niet naar de gateway, dus komt het nooit in de tunnel.

Hetzelfde gebeurt bij thuiswerkers: hun thuisrouter gebruikt vaak 192.168.1.0/24 of 192.168.0.0/24. Gebruikt kantoor ook dat bereik, dan werkt de VPN-verbinding naar die servers niet.

## Oplossingen

| Oplossing | Wanneer |
| --- | --- |
| **Omnummeren** | Beste oplossing op termijn, zeker bij eigen netwerken |
| **NAT in de tunnel** | Kantoor B wordt aan A getoond als bijvoorbeeld 10.99.1.0/24; de VPN-gateway vertaalt 10.99.1.x naar 192.168.1.x |
| **Beide kanten vertalen (twice NAT)** | Als ook de bronadressen van A bij B overlappen |

Met NAT in de tunnel moet ook DNS kloppen: namen van B moeten naar de vertaalde adressen wijzen.

## Voorkomen

- Gebruik voor bedrijfsnetwerken geen 192.168.0.0/24 of 192.168.1.0/24.
- Kies een minder voorkomend deel van 10.0.0.0/8 of 172.16.0.0/12 en leg het vast in het IP-plan.
- Spreek bij partnerkoppelingen vooraf adresbereiken af.

## Controle achteraf

- Vanaf A: ping naar het vertaalde adres van een server in B werkt, en in het log van de gateway is de vertaling zichtbaar.
---
id: vpn-dns-lekken-split-dns
title: DNS bij VPN-verbindingen: split DNS, DNS-lekken en naamresolutie die niet werkt
category: netwerken
subcategory: VPN
description: Legt uit hoe clients bij een VPN bepalen welke DNS-server ze gebruiken, wat split DNS is, wanneer DNS-vragen buiten de tunnel om gaan (DNS-lek) en hoe je dat op Windows controleert.
kind: troubleshooting
platform: Windows
difficulty: gemiddeld
tech: [Netwerken, VPN, DNS, Windows]
tags: [vpn-dns, split-dns, dns-lek, nrpt, interfacemetric, get-dnsclientnrptpolicy, resolve-dnsname, split-tunnel, windows]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/windows-server/networking/dns/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Ervoor zorgen dat interne namen via de VPN worden opgelost, en begrijpen waarom dat soms niet gebeurt.

## Hoe Windows een DNS-server kiest

- Elke netwerkadapter heeft eigen DNS-servers.
- Windows probeert meestal eerst de adapter met de laagste interfacemetric.
- Met **NRPT** (Name Resolution Policy Table) kun je vastleggen: namen eindigend op `corp.example.nl` altijd via de DNS-server van kantoor.

## Begrippen

- **Split tunnel:** alleen verkeer naar kantoornetwerken gaat door de VPN.
- **Split DNS:** alleen interne namen worden aan de interne DNS-server gevraagd.
- **DNS-lek:** DNS-vragen gaan via de gewone internetverbinding terwijl dat niet de bedoeling is, bijvoorbeeld bij een volledige tunnel.

## Controleren

```powershell
Get-DnsClientServerAddress | Where-Object ServerAddresses
Get-NetIPInterface | Sort-Object InterfaceMetric | Select-Object InterfaceAlias, AddressFamily, InterfaceMetric
Get-DnsClientNrptPolicy
Resolve-DnsName fileserver.corp.example.nl
```

## Veelvoorkomende problemen

| Symptoom | Oorzaak |
| --- | --- |
| Interne naam werkt niet, IP wel | DNS-server van de VPN niet gebruikt; voeg een NRPT-regel of DNS-suffix toe |
| Interne naam werkt pas na lange vertraging | Eerst wordt de thuisrouter gevraagd, die NXDOMAIN of een time-out geeft |
| Bij volledige tunnel gaan DNS-vragen naar de provider | Interfacemetric van de VPN-adapter te hoog; verlaag die |

## Controle achteraf

- `Resolve-DnsName` voor een interne naam geeft het interne adres, en in de uitvoer van `Get-DnsClientNrptPolicy` staat de juiste namespace.
---
id: glasvezel-ont-pppoe-provider-vlan
title: Eigen router achter glasvezel: ONT, PPPoE en het VLAN van de provider
category: netwerken
subcategory: WAN en internet
description: Legt uit hoe een glasvezelaansluiting is opgebouwd (ONT, router), waarom veel Nederlandse providers een VLAN-tag en soms PPPoE gebruiken, en welke gegevens je nodig hebt om een eigen router of firewall aan te sluiten.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, WAN, Glasvezel, PPPoE]
tags: [ont, glasvezel, pppoe, provider-vlan, vlan-tag, eigen-router, iptv, dhcp-wan, mtu]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: IETF RFC 2516 | https://datatracker.ietf.org/doc/html/rfc2516 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een eigen firewall of router direct op een glasvezelaansluiting zetten, zonder het modem van de provider.

## Onderdelen

- **ONT (Optical Network Terminal):** zet het licht uit de vezel om naar Ethernet. Soms een los kastje, soms ingebouwd in het modem.
- **Router of firewall:** krijgt via Ethernet de internetverbinding van de ONT.

## Wat je van de provider nodig hebt

| Gegeven | Voorbeeld |
| --- | --- |
| Internet-VLAN | Vaak een vaste tag, bijvoorbeeld VLAN 6 of 300 (per provider verschillend) |
| Verbindingsmethode | DHCP of PPPoE |
| PPPoE-gebruikersnaam en -wachtwoord | Soms willekeurig, soms verplicht |
| IPv6 | Prefixgrootte via DHCPv6-PD (bijvoorbeeld /48 of /56) |
| Extra diensten | IPTV en telefonie hebben soms eigen VLAN's |

## Instellen

1. Maak op de WAN-poort een VLAN-subinterface met de tag van de provider.
2. Kies DHCP of PPPoE op die subinterface.
3. Bij PPPoE: zet de MTU op 1492 (of gebruik baby jumbo frames als de provider en router dat ondersteunen).
4. Vraag IPv6 aan via DHCPv6 met prefix delegation.

## Veelvoorkomende fouten

- Geen VLAN-tag ingesteld: de verbinding komt niet op.
- Bij PPPoE een MTU van 1500: sommige websites laden niet (zie het artikel over MTU 1492).
- IPTV werkt niet omdat er een apart VLAN of multicast-instellingen nodig zijn.

## Controle achteraf

- Het WAN-adres is publiek (of het verwachte adres), en een ping naar internet werkt over IPv4 en IPv6.
