---
id: netwerk-captive-portal-werking-dns-http-interceptie
title: Captive portal werking met DNS- en HTTP-interceptie
category: netwerken
subcategory: Netwerkbeveiliging
description: Uitleg hoe een captive portal gastenverkeer onderschept met DNS- en HTTP-interceptie, OS-detectieprobes en een walled garden.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Security, Wi-Fi, DNS, HTTP]
tags: [captive portal, gastennetwerk, guest wifi, dns interceptie, http redirect, walled garden, rfc 8910, hsts, connectivity check, netwerktoegang]
wp: [B1-K2-W1, P2-K2-W1]
related: [wifi-wpa2-wpa3-enterprise-8021x, firewall-zones-dmz-stateful-nat, netwerk-radius-vs-tacacs-plus-vergelijking, dhcp-dora]
status: general
errorcodes: []
source: IEEE en IETF netwerkbeveiligingsstandaarden | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe een captive portal ongeauthenticeerd gastenverkeer omleidt naar een aanmeldpagina, waarom moderne browsers met HTTPS en HSTS extra aandacht vragen en hoe je portalproblemen diagnosticeert.

## Hoe een captive portal werkt

Zodra een client verbindt met een gasten-SSID of bezoekers-VLAN, krijgt het apparaat via DHCP een IP-adres, subnetmasker, gateway en DNS-server. De gateway, firewall of Wi-Fi-controller plaatst de client echter in een voorlopige firewall-status (`pre-auth`) waarin regulier internetverkeer wordt geblokkeerd.

1. Het besturingssysteem stuurt direct na verbinding een lichte HTTP-detectieprobe uit (bijvoorbeeld naar `msftconnecttest.com`, `captive.apple.com` of `connectivitycheck.gstatic.com`).
2. De portal-gateway onderschept deze aanvraag en stuurt een HTTP `302 Found`-redirect naar het inlogportaal.
3. Het besturingssysteem herkent dat het verwachte antwoord ontbreekt en opent automatisch een captive-portal-venster.
4. Na akkoord op voorwaarden, voucher-invoer of RADIUS-login voegt de controller het MAC- of IP-adres toe aan de geautoriseerde sessietabel (`post-auth`).

Moderne netwerken ondersteunen daarnaast **RFC 8910** (DHCP-optie `114` en IPv6 RA-optie `37`). Hiermee geeft het netwerk de portal-URL direct mee tijdens de IP-toewijzing, zonder verkeer te hoeven vervalsen.

## Vergelijking interceptiemethoden

| Methode | Werking | Effect op TLS en HSTS | Praktijkadvies |
| --- | --- | --- | --- |
| HTTP-interceptie (`302`) | Onderschept onversleuteld poort 80-verkeer en redirect naar portal | Geen certificaatfout op HTTP; werkt met OS-probes | Standaard fallback naast RFC 8910 |
| DNS-interceptie | Vervangt DNS-antwoorden door het IP van de portalserver | Veroorzaakt TLS-fouten en vervuilt DNS-cache na login | Vermijden of alleen met zeer korte TTL |
| HTTPS-interceptie | Onderschept poort 443 en toont eigen portalcertificaat | Certificaatwaarschuwing; geblokkeerd bij HSTS-sites | Niet gebruiken op gastennetwerken |
| DHCP-optie `114` (RFC 8910) | Meldt portal-URI expliciet via DHCP aan de client | Geen pakketmanipulatie; geen TLS-waarschuwing | Aanbevolen primaire methode |

## Walled garden en beveiliging

Een **walled garden** is een lijst met bestemmingen die al in de `pre-auth`-fase bereikbaar zijn. Denk aan interne DNS-servers, de portalserver zelf, CRL/OCSP-servers voor certificaatcontrole en eventuele externe login- of betaalproviders. Houd deze lijst zo klein mogelijk om misbruik via DNS-tunneling of open proxy-paden te voorkomen. Combineer een gastenportaal altijd met een gescheiden VLAN, `client isolation` en uitgaande firewallregels.

## Diagnose op een client

Met `curl` en `dig` controleer je of een client daadwerkelijk wordt omgeleid en of DNS-antwoorden worden aangepast.

```bash safe
# Controleer of een HTTP-detectieprobe een 302-redirect naar het portaal krijgt
curl -i -s --max-time 5 http://captive.apple.com/hotspot-detect.html

# Controleer of DNS een echt publiek IP of het interne portal-IP teruggeeft
dig +short example.com
```

Op Windows kun je de netwerkconnectiviteitsstatus en HTTP-redirect via PowerShell testen.

```powershell safe
# Test HTTP-probe zonder automatisch redirects te volgen
Invoke-WebRequest -Uri "http://www.msftconnecttest.com/connecttest.txt" -MaximumRedirection 0 -ErrorAction SilentlyContinue
```

## Voorbeeld

```text output
HTTP/1.1 302 Found
Location: https://portal.gast.bedrijf.local/login?orig=http://captive.apple.com/hotspot-detect.html
Cache-Control: no-store, no-cache, must-revalidate
Content-Length: 0
Connection: close
```

De HTTP `302 Found`-header met `Location` bevestigt dat de gateway het onversleutelde verkeer netjes omleidt naar het HTTPS-portaal, terwijl `Cache-Control: no-store` voorkomt dat de browser de redirect onthoudt na het inloggen.

## Veelvoorkomende fouten

- **Gebruiker opent een HSTS-website**: Sites zoals banken en grote zoekmachines dwingen HTTPS af via HSTS. De browser weigert een onderschepte redirect; test daarom altijd met een onversleutelde probe of herverbind Wi-Fi.
- **DNS geblokkeerd in pre-auth**: Zonder toegestane DNS-queries kan een client de portalnaam of detectieprobe niet opzoeken en verschijnt het aanmeldscherm nooit.
- **Te lange TTL bij DNS-interceptie**: Als de portal een DNS-antwoord met hoge TTL meestuurt, blijft de browser na autorisatie naar het portal-IP verwijzen.
- **MAC-randomisatie breekt terugkerende sessies**: Mobiele apparaten wisselen periodiek van MAC-adres als de sessie verloopt, waardoor gebruikers opnieuw moeten inloggen.
- **Geen segmentatie achter het portaal**: Een captive portal biedt geen Layer 2-versleuteling op open Wi-Fi; scheid gasten altijd van het bedrijfsnetwerk via een DMZ of gasten-VLAN.

## Controle achteraf

- Controleer dat een nieuw verbonden gastapparaat zonder handmatig typen een portalvenster krijgt op Windows, macOS, iOS en Android.
- Verifieer met `ping` of `curl` dat interne bedrijfs-IP-adressen zowel in `pre-auth` als in `post-auth` onbereikbaar blijven.
- Controleer op het portaal dat het HTTPS-certificaat geldig en vertrouwd is zonder browserwaarschuwingen.
- Test of een verlopen sessie opnieuw wordt omgeleid zonder dat DNS-caching het internetverkeer blokkeert.
---
id: netwerk-mdns-llmnr-multicast-naamresolutie-risicos
title: mDNS en LLMNR multicast-naamresolutie en risico's
category: netwerken
subcategory: Netwerkbeveiliging
description: Uitleg van mDNS en LLMNR voor lokale naamresolutie zonder DNS-server en hoe je spoofing- en credential-theft-risico's beperkt.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Security, DNS, Windows]
tags: [mdns, llmnr, nbns, netbios, multicast, naamresolutie, spoofing, responder, ntlm, udp 5353, udp 5355, hardening]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [firewall-zones-dmz-stateful-nat, netwerk-dhcp-snooping-binding-database-uitleg, netwerk-storm-control-broadcast-storm-beperken, netwerk-captive-portal-werking-dns-http-interceptie]
status: general
errorcodes: []
source: IEEE en IETF netwerkbeveiligingsstandaarden | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe lokale multicast-naamresolutie via LLMNR en mDNS werkt wanneer DNS geen antwoord geeft, welke aanvalsrisico's dit introduceert in bedrijfsnetwerken en hoe je deze protocollen gecontroleerd uitschakelt of beperkt.

## Werking van multicast-naamresolutie

In een bedrijfsnetwerk hoort interne DNS de enige gezaghebbende bron voor hostnamen te zijn. Wanneer een client echter een naam opvraagt die niet in het lokale `hosts`-bestand of in DNS staat — bijvoorbeeld door een typfout in een bestandsshare zoals `\\fielserver\data` — valt het besturingssysteem terug op lokale naamresolutieprotocollen.

De client stuurt dan een multicast- of broadcast-aanvraag naar alle apparaten binnen hetzelfde Layer 2-subnet met de vraag wie de gezochte naam bezit. Omdat **LLMNR** (Link-Local Multicast Name Resolution), **mDNS** (Multicast DNS) en **NBNS** (NetBIOS Name Service) geen authenticatie of vertrouwensketen gebruiken, accepteert de client het eerste binnenkomende antwoord.

## Vergelijking van lokale naamresolutieprotocollen

| Protocol | Poort en transport | Adres en bereik | Typisch gebruik | Belangrijkste risico |
| --- | --- | --- | --- | --- |
| Interne DNS | UDP/TCP `53` | Unicast naar geconfigureerde DNS-server | Domein- en internetresolutie | Beheersbaar met AD-DNS en DNSSEC |
| LLMNR | UDP `5355` | Multicast `224.0.0.252` / `ff02::1:3` | Windows fallback binnen een subnet | Eenvoudig te spoofen voor NTLM-hashdiefstal |
| mDNS | UDP `5353` | Multicast `224.0.0.251` / `ff02::fb` | `.local`-namen, AirPrint, Chromecast, Linux/macOS | Naamspoofing en ongewenste service-discovery |
| NBNS (NetBIOS) | UDP `137` | Subnet-broadcast | Verouderde Windows-netwerken | Broadcast-vervuiling en NBNS-poisoning |

## Beveiligingsrisico's in bedrijfsnetwerken

Een aanvaller op hetzelfde VLAN kan passief meeluisteren op UDP `5355`, `5353` en `137` (bekend van tools zoals Responder) en direct antwoorden op elke mislukte DNS-aanvraag.

- **Credential harvesting**: De client verbindt vervolgens via SMB of HTTP met het IP van de aanvaller en stuurt automatisch een Net-NTLMv2-challenge/response mee, die offline gekraakt kan worden.
- **NTLM relaying**: Als SMB signing ontbreekt op andere servers, kan de aanvaller de authenticatie direct doorsturen naar een kwetsbaar systeem.
- **Verkeerde vertrouwensgrenzen**: Zonder scheiding tussen werkstations en IoT/printers kunnen mDNS-services onbedoeld zichtbaar worden of vervalste printers aanbieden.

## Status controleren en uitschakelen

Controleer op een Windows-werkstation eerst de huidige LLMNR-instelling en de NetBIOS-status per netwerkadapter.

```powershell safe
# Controleer of LLMNR via beleid is uitgeschakeld (EnableMulticast = 0 betekent uit)
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\DNSClient" -Name "EnableMulticast" -ErrorAction SilentlyContinue

# Controleer NetBIOS-status per actieve IP-interface (2 = uitgeschakeld)
Get-CimInstance Win32_NetworkAdapterConfiguration -Filter "IPEnabled = TRUE" |
  Select-Object Description, TcpipNetbiosOptions
```

In een Active Directory-omgeving schakel je LLMNR centraal uit via Group Policy (`Computer Configuration > Administrative Templates > Network > DNS Client > Turn off multicast name resolution = Enabled`). Voor stand-alone beheer of een testmachine kan dezelfde beleidsinstelling via PowerShell worden gezet.

```powershell change
# Schakel LLMNR uit via het Windows-beleidspad
New-Item -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\DNSClient" -Force | Out-Null
Set-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\DNSClient" -Name "EnableMulticast" -Type DWord -Value 0

# Schakel mDNS op Windows DNS-client uit indien niet benodigd
Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\Dnscache\Parameters" -Name "EnableMDNS" -Type DWord -Value 0
```

## Voorbeeld

```text output
EnableMulticast : 0
PSPath          : Microsoft.PowerShell.Core\Registry::HKEY_LOCAL_MACHINE\SOFTWARE\Policies\Microsoft\Windows NT\DNSClient

Description                               TcpipNetbiosOptions
-----------                               -------------------
Intel(R) Ethernet Connection (14) I219-LM                   2
```

In deze uitvoer staat `EnableMulticast` op `0` (LLMNR uit) en `TcpipNetbiosOptions` op `2` (NetBIOS over TCP/IP uitgeschakeld). Een niet-bestaande naam veroorzaakt nu alleen nog een reguliere DNS-fout zonder multicast-fallback.

## Veelvoorkomende fouten

- **Alleen LLMNR uitschakelen en NBNS aan laten**: Zodra LLMNR uitstaat, valt Windows alsnog terug op NetBIOS-broadcasts (UDP `137`) als NetBIOS niet ook via DHCP-optie `001` of NIC-instelling is uitgeschakeld.
- **mDNS blokkeren in een VLAN met AirPrint of Chromecast**: In scholen en kantoren met Apple- of Cast-apparatuur stopt discovery direct. Plaats zulke apparaten liever in een apart VLAN met een gecontroleerde mDNS-reflector.
- **Vergeten dat interne DNS-records ontbreken**: Als oudere servers alleen via NetBIOS of `.local` werden gevonden, breken koppelingen pas na het uitschakelen; voeg eerst nette A-records toe in DNS.
- **SMB signing niet afdwingen**: Het uitschakelen van multicast-resolutie verkleint het aanvalsoppervlak, maar vervangt SMB signing en NTLM-beperking niet.

## Controle achteraf

- Controleer met `gpresult /r` op een domein-client dat de DNS-client GPO correct is toegepast.
- Voer een opzoeking uit naar een niet-bestaande hostnaam en controleer met een packet capture dat er geen verkeer meer vertrekt naar UDP `5355`, `5353` of `137`.
- Verifieer dat alle reguliere shares, printers en interne webapplicaties nog probleemloos via FQDN en interne DNS werken.
---
id: netwerk-radius-vs-tacacs-plus-vergelijking
title: RADIUS versus TACACS+ vergelijking voor AAA-beveiliging
category: netwerken
subcategory: Netwerkbeveiliging
description: Overzicht van de verschillen tussen RADIUS en TACACS+ op protocol, versleuteling, AAA-scheiding en inzet bij netwerktoegang en beheer.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Security, Switching]
tags: [radius, tacacs+, aaa, authenticatie, autorisatie, accounting, 802.1x, apparaatbeheer, udp 1812, tcp 49, shared secret, netwerkbeheer]
wp: [B1-K2-W1, B1-K2-W2]
related: [wifi-wpa2-wpa3-enterprise-8021x, netwerk-captive-portal-werking-dns-http-interceptie, firewall-zones-dmz-stateful-nat, cisco-port-security-dhcp-snooping-dai]
status: general
errorcodes: []
source: IEEE en IETF netwerkbeveiligingsstandaarden | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snel de juiste keuze kunnen maken tussen RADIUS en TACACS+ bij het ontwerpen en beheren van centrale AAA-beveiliging (Authentication, Authorization en Accounting) voor netwerktoegang en infrastructuurbeheer.

## AAA-architectuur in het kort

Zonder centrale AAA-server moeten gebruikersnamen en wachtwoorden lokaal op elke switch, router of firewall worden onderhouden. Dat leidt tot zwak beheer en ontbrekende auditlogs. Met AAA stuurt het netwerkapparaat (de NAS of AAA-client) elke aanmeldpoging door naar een centrale server, zoals Microsoft NPS, FreeRADIUS of Cisco ISE.

- **Authentication**: Wie probeert toegang te krijgen en kloppen de inloggegevens?
- **Authorization**: Welke VLAN-toewijzing, ACL of CLI-commando's mag deze gebruiker gebruiken?
- **Accounting**: Wie heeft wanneer ingelogd, hoe lang duurde de sessie en welke commando's zijn uitgevoerd?

## Vergelijking RADIUS en TACACS+

| Kenmerk | RADIUS | TACACS+ |
| --- | --- | --- |
| Standaardisatie | Open IETF-standaard (RFC 2865 / 2866) | IETF-specificatie (RFC 8907), oorspronkelijk Cisco |
| Transport en poorten | UDP `1812` (auth) en `1813` (acct); legacy `1645`/`1646` | TCP `49` voor alle AAA-verkeer |
| Versleuteling van pakket | Versleutelt standaard alleen het wachtwoordveld (of volledig via RadSec/TLS) | Versleutelt de volledige payload (body) van het pakket |
| AAA-scheiding | Combineert authenticatie en autorisatie in een uitwisseling | Strikt gescheiden: aparte stappen voor auth, authz en acct |
| Commando-autorisatie | Beperkt tot privilege-niveau of sessie-attributen | Per afzonderlijk CLI-commando te controleren en te loggen |
| Beste toepassing | Netwerktoegang: 802.1X Wi-Fi/wired, VPN, captive portal | Apparaatbeheer: SSH/CLI-toegang op switches, routers en firewalls |

## Praktische keuzehulp

In de meeste bedrijfsnetwerken worden beide protocollen naast elkaar gebruikt:

- Kies **RADIUS** voor eindgebruikers en endpoints. Het werkt naadloos samen met EAP-methoden voor 802.1X, dynamische VLAN-toewijzing, VPN-gateways en gastenportalen.
- Kies **TACACS+** voor beheerders die via SSH inloggen op netwerkapparatuur. Dankzij de strikte scheiding van AAA kun je bijvoorbeeld een junior beheerder wel `show`-commando's toestaan maar `configure terminal` weigeren, inclusief volledige commandologging.

## Configuratie- en diagnosevoorbeelden

Onderstaand switch-voorbeeld richt TACACS+ in voor beheerderslogin met een verplichte fallback naar de lokale gebruikersdatabase als de TACACS+-server onbereikbaar is.

```cisco change
aaa new-model
tacacs server TACACS-PRI
 address ipv4 10.10.20.15
 key 7 <geheim-shared-secret>
aaa group server tacacs+ MGMT-TACACS
 server name TACACS-PRI
aaa authentication login default group MGMT-TACACS local
aaa authorization exec default group MGMT-TACACS local
aaa accounting commands 15 default start-stop group MGMT-TACACS
ip tacacs source-interface Vlan99
```

Gebruik `show`- en `test`-commando's om de bereikbaarheid en statistieken zonder lopende sessies te verstoren te controleren.

```cisco safe
show aaa servers
show tacacs
test aaa group MGMT-TACACS beheerder <testwachtwoord> new-code
```

## Voorbeeld

```text output
TACACS+: id 1, priority 1, host 10.10.20.15, auth-port 49
         State: UP, current duration 14285s
         Total requests: 84, timeouts: 0, failures: 1
         Average response time: 12ms
```

De status `UP` met `0` timeouts en een lage responstijd bevestigt dat TCP-poort `49` bereikbaar is en de shared secret tussen switch en TACACS+-server overeenkomt.

## Veelvoorkomende fouten

- **Lokale fallback vergeten**: Zonder `local` achter de servergroep sluit je jezelf volledig buiten zodra de AAA-server uitvalt of het management-VLAN verstoord raakt.
- **Verkeerde bron-interface**: Als de switch AAA-verkeer verstuurt vanaf een ander IP-adres dan op de AAA-server als client is geregistreerd, weigert de server elk pakket.
- **Ongelijke shared secret of poortkeuze**: Een typfout in de shared secret of het door elkaar gebruiken van UDP `1645`/`1646` en `1812`/`1813` bij RADIUS leidt tot stille timeouts of auth-fouten.
- **Onbeveiligd managementpad**: RADIUS versleutelt zonder RadSec (TCP `2083`) niet de hele payload; stuur AAA-verkeer daarom altijd via een gescheiden management-VLAN of VPN-tunnel.

## Controle achteraf

- Laat je huidige SSH-sessie open en test in een tweede venster het inloggen met een AAA-account voordat je wijzigingen opslaat.
- Controleer op de AAA-server of de inlogpoging, het toegekende recht en een uitgevoerd `show`-commando correct in de accounting-logs verschijnen.
- Simuleer of verifieer dat het lokale noodaccount alleen werkt wanneer de AAA-server daadwerkelijk onbereikbaar is.
---
id: netwerk-dhcp-snooping-binding-database-uitleg
title: DHCP Snooping en de binding database uitgelegd
category: netwerken
subcategory: Switching en toegang
description: Werking van DHCP Snooping om rogue DHCP-servers te blokkeren met trusted en untrusted poorten en een binding database op te bouwen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Switching, Security]
tags: [dhcp snooping, binding database, trusted port, untrusted port, rogue dhcp, dhcp starvation, option 82, dai, ip source guard, layer 2 security]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [dhcp-dora, cisco-port-security-dhcp-snooping-dai, netwerk-storm-control-broadcast-storm-beperken, netwerk-mdns-llmnr-multicast-naamresolutie-risicos]
status: general
errorcodes: []
source: IEEE en IETF netwerkbeveiligingsstandaarden | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe DHCP Snooping het Layer 2-netwerk beschermt tegen valse DHCP-servers en adresuitputting, en hoe de DHCP Snooping binding database als vertrouwensbron dient voor vervolgbeveiliging zoals DAI en IP Source Guard.

## Bescherming tegen rogue DHCP en starvation

Tijdens het DHCP-proces (DORA) stuurt een client een broadcast (`DHCPDISCOVER`) uit. Elke DHCP-server in hetzelfde broadcastdomein mag antwoorden. Een per ongeluk aangesloten thuisrouter of een malafide **rogue DHCP-server** kan sneller reageren dan de bedrijfsserver en een verkeerde default gateway of DNS-server uitdelen, wat direct tot een Man-in-the-Middle-positie of storing leidt.

**DHCP Snooping** draait op Layer 2-switches en verdeelt alle switchpoorten in twee rollen: **trusted** en **untrusted**. Standaard is elke poort untrusted zodra DHCP Snooping actief is. Ontvangt de switch een `DHCPOFFER`, `DHCPACK` of `DHCPNAK` op een untrusted poort, dan wordt het pakket direct weggegooid. Daarnaast beperkt rate-limiting het aantal DHCP-aanvragen per seconde om **DHCP starvation** (het leegtrekken van de IP-pool met vervalste MAC-adressen) tegen te gaan.

## Vergelijking trusted en untrusted poorten

| Kenmerk | Trusted poort | Untrusted poort |
| --- | --- | --- |
| Typische aansluiting | Uplink naar distributieswitch, router of echte DHCP-server | Access-poorten voor werkstations, printers en Wi-Fi-clients |
| DHCP-clientberichten (`DISCOVER`, `REQUEST`) | Toegestaan | Toegestaan (met rate limit) |
| DHCP-serverberichten (`OFFER`, `ACK`, `NAK`) | Toegestaan | Geblokkeerd en gedropt |
| MAC-verificatie bronadres | Niet afgedwongen | Controleert of Layer 2-MAC overeenkomt met `CHADDR` |
| Opname in binding database | Nee, alleen gebruikt om geldige leases te bevestigen | Ja, elke succesvolle `DHCPACK` maakt een record aan |

## Opbouw en rol van de binding database

Zodra een client op een untrusted poort een geldige `DHCPACK` ontvangt via een trusted poort, registreert de switch een record in de **DHCP Snooping binding database**. Elk record koppelt exact vijf gegevens:

- MAC-adres van de client
- Toegewezen IP-adres
- Resterende lease-tijd
- VLAN-nummer
- Switch-interface

Deze tabel is essentieel voor andere Layer 2-beveiligingen. **Dynamic ARP Inspection (DAI)** gebruikt de binding database om te controleren of ARP-antwoorden kloppen, en **IP Source Guard (IPSG)** blokkeert uitgaand verkeer met gespoofte IP-adressen. Omdat de tabel standaard in het RAM staat, schrijven beheerders de database vaak weg naar flash of een TFTP-server zodat bindings na een herstart behouden blijven.

## Configuratie en controle op een switch

Op een access-switch schakel je DHCP Snooping globaal en per gebruikers-VLAN in. Zet **Option 82** (`information option`) uit op pure Layer 2 access-switches zonder DHCP-relay, omdat sommige DHCP-servers pakketten met een leeg `giaddr`-veld en Option 82 weigeren.

```cisco change
ip dhcp snooping
ip dhcp snooping vlan 10,20
no ip dhcp snooping information option

interface GigabitEthernet0/1
 description Uplink-naar-Core-en-DHCP
 ip dhcp snooping trust

interface range GigabitEthernet0/2 - 24
 ip dhcp snooping limit rate 15
```

Controleer daarna de actieve status en de opgebouwde bindings.

```cisco safe
show ip dhcp snooping
show ip dhcp snooping binding
show ip dhcp snooping statistics
```

## Voorbeeld

```text output
MacAddress          IpAddress        Lease(sec)  Type           VLAN  Interface
------------------  ---------------  ----------  -------------  ----  --------------------
00:50:56:8A:11:4C   10.10.10.42      28740       dhcp-snooping  10    GigabitEthernet0/5
3C:52:82:1F:90:B2   10.10.20.18      28612       dhcp-snooping  20    GigabitEthernet0/11
Total number of bindings: 2
```

Elke regel toont een gevalideerde lease op een untrusted poort. Zolang een client hier voorkomt, kunnen DAI en IP Source Guard het verkeer op die poort zonder valse meldingen doorlaten.

## Veelvoorkomende fouten

- **Uplink vergeten op `trust` te zetten**: Zonder trusted uplink blokkeert de switch elk antwoord van de legitieme DHCP-server en krijgen clients een APIPA-adres (`169.254.x.x`).
- **Option 82 actief laten op Layer 2 access-switches**: De switch voegt Option 82 toe terwijl `giaddr` op `0.0.0.0` blijft staan; een upstream relay of server dropt het pakket dan ongemerkt.
- **Te lage rate limit instellen**: Een limiet van `1` of `2` pakketten per seconde kan een poort in `err-disable` zetten wanneer een IP-telefoon en aangesloten pc tegelijk opstarten.
- **Statische IP-apparaten vergeten**: Servers of printers met een vast IP verschijnen niet automatisch in de binding database; maak daarvoor handmatige statische bindings aan als je ook DAI gebruikt.

## Controle achteraf

- Vernieuw een IP-adres op een testclient met `ipconfig /release` en `ipconfig /renew` en controleer dat het adres direct in `show ip dhcp snooping binding` verschijnt.
- Verifieer met `show ip dhcp snooping` dat alleen uplinks en de poort van de DHCP-server als `Trusted = yes` staan vermeld.
- Controleer `show ip dhcp snooping statistics` op onverwachte drops door rate-limiting of Option 82.
---
id: netwerk-storm-control-broadcast-storm-beperken
title: Storm Control configureren om broadcast storms te beperken
category: netwerken
subcategory: Switching en toegang
description: Werking en configuratie van Storm Control op Layer 2-switches om broadcast-, multicast- en unknown-unicast-storms tijdig te begrenzen.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Switching, Security]
tags: [storm control, broadcast storm, multicast storm, unknown unicast, layer 2 loop, switching, threshold, err-disable, snmp trap, beschikbaarheid]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [spanning-tree-stp-rstp-uitleg, cisco-port-security-dhcp-snooping-dai, netwerk-dhcp-snooping-binding-database-uitleg, netwerk-mdns-llmnr-multicast-naamresolutie-risicos]
status: general
errorcodes: []
source: IEEE en IETF netwerkbeveiligingsstandaarden | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe een Layer 2 traffic storm een netwerk kan platleggen, hoe Storm Control buitensporig broadcast-, multicast- en unknown-unicast-verkeer per poort begrenst en hoe je drempelwaarden veilig afstemt en verifieert.

## Wat een traffic storm veroorzaakt

Op Layer 2 hebben Ethernet-frames geen TTL-veld (Time To Live). Zodra een switchlus ontstaat — bijvoorbeeld door een verkeerd aangesloten desktopswitch zonder Spanning Tree — of wanneer een defecte netwerkkaart continu foutieve frames verzendt, vermenigvuldigt het verkeer zich binnen seconden.

Switchpoorten raken volledig verzadigd, de CPU van aangesloten clients en switches schiet omhoog en het hele VLAN wordt onbereikbaar. **Spanning Tree (STP/RSTP)** en **BPDU Guard** zijn bedoeld om lussen te voorkomen; **Storm Control** werkt als vangnet door het maximale verkeersvolume per poort te begrenzen voordat het hele netwerk uitvalt.

## Vergelijking verkeerstypen en drempelrichtlijnen

| Verkeerstype | Voorbeeld in de praktijk | Impact bij overbelasting | Richtlijn op 1 Gbps access-poort |
| --- | --- | --- | --- |
| Broadcast | ARP-aanvragen, DHCP Discover, NetBIOS | Elke host in het VLAN moet elk frame verwerken | `5%` tot `10%` (of `100-500 pps`) |
| Multicast | mDNS, routingprotocollen, IPTV/streaming | Overspoelt alle poorten zonder IGMP Snooping | `10%` tot `20%` (afhankelijk van media) |
| Unknown unicast | Frames naar onbekende bestemming-MAC | Wordt geflood als broadcast binnen het VLAN | `10%` tot `20%` |

## Drempelwaarden en acties

Storm Control meet per interval (meestal elke seconde) hoeveel inkomend verkeer van een bepaald type een interface binnenkomt. Dit kan worden uitgedrukt als percentage van de poortsnelheid, in bits per seconde (`bps`) of in pakketten per seconde (`pps`).

- **Rising threshold (bovengrens)**: Zodra het verkeer deze grens bereikt, grijpt de switch in en dropt alle extra frames van dat type op de poort.
- **Falling threshold (ondergrens)**: Zodra het verkeer weer onder deze lagere waarde zakt, laat de switch het verkeer opnieuw door. Dit voorkomt snel klapperen rond een grenswaarde.
- **Acties**: Standaard filtert de switch het overschot. Aanvullend kun je `action trap` instellen voor een SNMP-melding, of `action shutdown` om de probleem-poort direct in `err-disable` te plaatsen.

## Configuratie en diagnose op een switch

Stel Storm Control primair in op access-poorten met een realistische stijgende en dalende drempelwaarde. Kies op kritieke poorten voor `trap` in plaats van `shutdown`.

```cisco change
interface range GigabitEthernet0/1 - 24
 storm-control broadcast level 10.00 5.00
 storm-control multicast level 20.00 10.00
 storm-control unicast level 20.00 10.00
 storm-control action trap
```

Controleer bij traagheid of uitval direct de status van Storm Control en de interface-tellers.

```cisco safe
show storm-control broadcast
show storm-control multicast
show interfaces GigabitEthernet0/7 counters
show interfaces status err-disabled
```

## Voorbeeld

```text output
Interface  Filter State   Upper        Lower        Current
---------  -------------  -----------  -----------  ----------
Gi0/6      Forwarding     10.00%        5.00%        0.12%
Gi0/7      Blocking       10.00%        5.00%       46.85%
Gi0/8      Forwarding     10.00%        5.00%        0.08%
```

Op `Gi0/7` staat `Filter State` op `Blocking` omdat het broadcastverkeer `46.85%` bedraagt en daarmee ruim boven de bovengrens van `10.00%` uitkomt. De rest van de poorten blijft beschermd terwijl je de aangesloten client of desktopswitch op `Gi0/7` kunt onderzoeken.

## Veelvoorkomende fouten

- **Te strenge drempel op een trunk of uplink**: Over een uplink loopt gebundeld verkeer van veel clients en VLAN's. Een lage broadcast- of multicastlimiet of `action shutdown` op een uplink kan een hele afdeling afsluiten.
- **Storm Control gebruiken in plaats van STP**: Storm Control dempt symptomen maar lost een Layer 2-lus niet op; laat RSTP, PortFast en BPDU Guard altijd actief.
- **Geen rekening houden met `bps` versus `pps`**: Een stortvloed aan kleine 64-byte ARP-frames kan al veel CPU belasten bij een laag percentage bandbreedte; op drukke segmenten is `pps` vaak nauwkeuriger.
- **Vergeten een `err-disable` poort te herstellen**: Bij `action shutdown` blijft de poort uit tot een beheerder na het oplossen van de oorzaak `shutdown` en `no shutdown` uitvoert of `errdisable recovery` configureert.

## Controle achteraf

- Controleer met `show storm-control` dat alle access-poorten in de status `Forwarding` staan met lage basisbelasting (meestal onder `1%`).
- Verifieer dat SNMP-traps of syslog-meldingen binnenkomen op het monitoringsysteem wanneer een drempel wordt overschreden.
- Controleer op uplinks dat de drempelwaarden ruim boven normaal piekverkeer liggen en niet op `action shutdown` staan.
