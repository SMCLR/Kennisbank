---
id: dns-over-https-doh-dot-beheer
title: DNS over HTTPS (DoH) en DNS over TLS (DoT) beheren in bedrijfsnetwerken
category: netwerken
subcategory: dns-en-naamresolutie
description: Beheer en controleer versleuteld DNS-verkeer via DoH en DoT zodat interne naamresolutie, split-horizon DNS en DNS-filtering betrouwbaar blijven werken.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [DNS, DoH, DoT, Group Policy, systemd-resolved]
tags: [dns over https, doh, dns over tls, dot, poort 853, poort 443, canary domain, split-horizon dns, dns filtering, encrypted dns, groepsbeleid, browser dns]
wp: [P2-K1-W1, P2-K1-W2, B1-K2-W2]
related: [dns-resolving-proces, firewall-zones-dmz-stateful-nat, wireshark-tcpdump-filters, osi-en-tcpip-model]
status: practice
errorcodes: []
source: RFC 8484 DNS Queries over HTTPS en Microsoft Encrypted DNS | https://datatracker.ietf.org | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditionele DNS gebruikt onversleutelde pakketten op UDP/TCP-poort 53, waardoor meeluisteren of manipulatie onderweg mogelijk is. DNS over TLS (DoT) en DNS over HTTPS (DoH) versleutelen deze verzoeken. In bedrijfsnetwerken veroorzaakt ongecontroleerde DoH in webbrowsers echter problemen omdat clients de interne Active Directory DNS-servers, split-horizon zones en zakelijke DNS-securityfilters omzeilen. Je gebruikt deze werkwijze om gecontroleerd eigen versleutelde resolvers aan te bieden en publieke DoH-servers te blokkeren.

## Protocolvergelijking en enterprise-beheer

Onderstaande tabel vergelijkt klassieke DNS met de versleutelde varianten vanuit beheer- en firewallperspectief.

| Kenmerk | Klassieke DNS | DNS over TLS (DoT) | DNS over HTTPS (DoH) |
| --- | --- | --- | --- |
| Standaard | RFC 1035 | RFC 7858 | RFC 8484 |
| Transport en poort | UDP/TCP 53 | TCP 853 met TLS | TCP 443 met HTTPS/HTTP2/3 |
| Herkenbaarheid op firewall | Zeer eenvoudig (poort 53) | Eenvoudig (aparte poort 853) | Lastig (mengt met regulier webverkeer) |
| Typische implementatie | OS-resolver, AD DNS | `systemd-resolved`, routers, Android | Browsers (Edge, Chrome, Firefox), Windows 11 |
| Split-horizon risico | Laag bij DHCP-sturing | Gemiddeld | Hoog wanneer browser eigen resolver kiest |

> [!VERIFIEER] Groepsbeleidspaden voor browser-DoH verschillen tussen Microsoft Edge, Google Chrome en Mozilla Firefox ADMX-templates en wijzigen soms per major browser-release.

### Windows-clients en browsers centraal sturen

Op Windows Server en Windows 11 kun je interne DoH-templates registreren en tegelijkertijd afdwingen dat browsers geen externe resolvers gebruiken:

```powershell change admin
# Registreer een interne bedrijfs-DoH-resolver op Windows 11 / Server 2022+
Add-DnsClientDohServerAddress -ServerAddress "10.20.10.10" `
    -DohTemplate "https://dns01.contoso.local/dns-query" `
    -AllowFallbackToUdp $false -AutoUpgrade $true

# Schakel DoH in Microsoft Edge uit via registerbeleid (GPO-equivalent)
New-Item -Path "HKLM:\SOFTWARE\Policies\Microsoft\Edge" -Force | Out-Null
Set-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Edge" -Name "DnsOverHttpsMode" -Value "off" -Type String
```

Voor Mozilla Firefox kun je op je interne DNS-server ook het canary-domein `use-application-dns.net` met `NXDOMAIN` beantwoorden als signaal dat het netwerk eigen DNS-beleid voert, al blijft expliciete GPO-configuratie betrouwbaarder.

### Linux DoT configureren en firewallblokkade

Op Linux-werkstations of servers configureer je DoT centraal in `/etc/systemd/resolved.conf`, terwijl de firewall poort 853 naar buiten en bekende publieke DoH-IP-lijsten blokkeert:

```bash change admin
# Configureer systemd-resolved voor opportunistische of strikte DoT naar interne DNS
cat << 'EOF' > /etc/systemd/resolved.conf
[Resolve]
DNS=10.20.10.10#dns01.contoso.local 10.20.10.11#dns02.contoso.local
FallbackDNS=
DNSOverTLS=yes
Domains=~contoso.local
EOF

systemctl restart systemd-resolved
```

## Voorbeeld

Op werkstation `CL-WIN11-04` in domein `contoso.local` controleer je welke DoH-servers geregistreerd staan en hoe `systemd-resolved` op Linux-server `SRV-APP-02` de TLS-status rapporteert:

```powershell safe
Get-DnsClientDohServerAddress | Select-Object ServerAddress, DohTemplate, AutoUpgrade, AllowFallbackToUdp
Resolve-DnsName -Name "intranet.contoso.local" -Server "10.20.10.10"
```

```text output
ServerAddress DohTemplate                          AutoUpgrade AllowFallbackToUdp
------------- -----------                          ----------- ------------------
10.20.10.10   https://dns01.contoso.local/dns-query True        False

Name                   Type   TTL   Section    IPAddress
----                   ----   ---   -------    ---------
intranet.contoso.local A      3600  Answer     10.20.20.50
```

Op `SRV-APP-02` geeft `resolvectl status` bevestiging van actieve DoT:

```text output
Global
         Protocols: +LLMNR +mDNS +DNSOverTLS DNSSEC=no/unsupported
  resolv.conf mode: stub
Current DNS Server: 10.20.10.10#dns01.contoso.local
       DNS Servers: 10.20.10.10#dns01.contoso.local 10.20.10.11#dns02.contoso.local
        DNS Domain: ~contoso.local
```

## Veelvoorkomende fouten

- **Alleen UDP/TCP-poort 53 en TCP-poort 853 op de firewall blokkeren:** Browsers vallen dan geruisloos terug op publieke DoH via TCP-poort 443, tenzij je browserbeleid via GPO/MDM afdwingt én bekende DoH-resolvers op IP en SNI blokkeert.
- **Certificaat-SAN komt niet overeen met de DoT/DoH-servernaam:** Bij strikte DoT (`DNSOverTLS=yes`) faalt alle naamresolutie zodra het TLS-certificaat op `10.20.10.10` verloopt of niet vertrouwd wordt door de interne PKI.
- **`AllowFallbackToUdp` op `$true` laten staan bij beveiligde profielen:** Een aanvaller op een publiek wifi-netwerk kan dan DoH blokkeren en een downgrade naar onversleutelde UDP 53 afdwingen.
- **Kip-ei-probleem bij certificaatvalidatie (CRL/OCSP):** Als de client een CRL-hostnaam moet opzoeken via DoH om het certificaat van diezelfde DoH-server te valideren, ontstaat een deadlock.

## Controle achteraf

Verifieer dat clients interne namen oplossen en geen verbinding kunnen opbouwen naar externe DoT/DoH-resolvers:

```powershell safe
# Controleer of externe DoT (poort 853) door de firewall wordt tegengehouden
Test-NetConnection -ComputerName 1.1.1.1 -Port 853
# Controleer actief groepsbeleid voor browser-DoH
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Edge" -Name "DnsOverHttpsMode"
```
---
id: ntp-stratum-chrony-ptp-tijdsynchronisatie
title: Tijdsynchronisatie met NTP, Stratum-lagen, Chrony en PTP
category: netwerken
subcategory: netwerkbeheer
description: Ontwerp en beheer nauwkeurige tijdsynchronisatie via NTP, Chrony, Windows Time en PTP voor betrouwbare authenticatie, logging en certificaten.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [NTP, Chrony, W32Time, PTP]
tags: [ntp, tijdsynchronisatie, stratum, chrony, chronyc, w32time, ptp, ieee 1588, kerberos klokverschil, udp 123, pdc emulator, tijdserver]
wp: [B1-K1-W2, P2-K1-W1, P2-K2-W1]
related: [syslog-protocol-facilities-severities, osi-en-tcpip-model, firewall-zones-dmz-stateful-nat, wireshark-tcpdump-filters]
status: general
errorcodes: []
source: RFC 5905 Network Time Protocol v4 en Chrony Project Documentation | https://chrony-project.org | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Nauwkeurige systeemtijd is essentieel in elk bedrijfsnetwerk. Kerberos-authenticatie in Active Directory weigert standaard tickets bij meer dan 5 minuten tijdsverschil (`KRB_AP_ERR_SKEW`), TLS-certificaten en TOTP-tokens falen bij verlopen kloktijd en forensische analyse van syslog-regels wordt onbruikbaar zonder uniforme tijdstempels. Dit artikel behandelt de opbouw van NTP-stratumlagen, configuratie met `chrony` en `w32time`, en wanneer je Precision Time Protocol (PTP) inzet.

## Stratum-hiërarchie en protocolvergelijking

NTP organiseert tijdsbronnen in lagen (Stratum 0 t/m 15), waarbij Stratum 16 aangeeft dat een systeem ongesynchroniseerd is:

- **Stratum 0:** Fysieke referentieklok zoals een atoomklok (cesium/rubidium) of GNSS/GPS-ontvanger (geen IP-netwerknode).
- **Stratum 1:** Primaire tijdserver direct fysiek gekoppeld aan een Stratum 0-bron (bijv. via PPS-signaal).
- **Stratum 2:** Bedrijfs-tijdservers (zoals de AD PDC Emulator of centrale core-switches) die synchroniseren met meerdere Stratum 1-servers.
- **Stratum 3 t/m 15:** Interne servers, switches en werkstations die tijd afnemen van de eigen interne Stratum 2-laag.

| Eigenschap | NTPv4 (`chrony` / `ntpd`) | Windows Time (`W32Time`) | PTP (IEEE 1588v2) |
| --- | --- | --- | --- |
| Netwerkpoorten | UDP 123 | UDP 123 (met MS-SNTP uitbreidingen) | UDP 319 (Event) en UDP 320 (General) / L2 |
| Typische nauwkeurigheid | 0,5 tot 10 milliseconde op LAN | 1 tot 50 milliseconde (standaard AD) | Sub-microseconde (nanoseconden met HW-stamping) |
| Hardware-ondersteuning nodig | Nee | Nee | Ja (Boundary/Transparent Clocks op NIC en switch) |
| Toepassingsgebied | Servers, switches, firewalls, AD | Windows-domeinhiërarchie | Financiële handel, telecom (5G), AV-broadcast (SMPTE) |

> [!VERIFIEER] Op virtuele machines synchroniseert de hypervisor-agent (VMware Tools / Hyper-V Time Sync) soms parallel met NTP. Op domeincontrollers schakel je periodieke host-time-sync uit (behoud alleen sync na VM-resume) om kloksprongen tegen te gaan.

### Configuratie op Linux (Chrony) en Windows (PDC Emulator)

Gebruik altijd minimaal vier onafhankelijke upstream tijdbronnen (`iburst`) zodat het selectie-algoritme één foutieve klok (*falseticker*) kan detecteren en uitsluiten:

```bash change admin
# /etc/chrony/chrony.conf op interne Linux-tijdserver SRV-NTP-01 (10.20.10.5)
cat << 'EOF' > /etc/chrony/chrony.conf
server ntp1.nl.net iburst
server ntp2.nl.net iburst
pool 2.nl.pool.ntp.org iburst maxsources 2
driftfile /var/lib/chrony/chrony.drift
makestep 1.0 3
rtcsync
allow 10.20.0.0/16
EOF

systemctl restart chronyd
```

Op de Active Directory Domain Controller met de PDC Emulator FSMO-rol verwijs je naar de interne NTP-laag:

```powershell change admin
w32tm /config /manualpeerlist:"10.20.10.5,0x8 10.20.10.6,0x8" /syncfromflags:manual /reliable:yes /update
Restart-Service w32time
w32tm /resync /rediscover
```

## Voorbeeld

Je controleert op `SRV-NTP-01` de bronselectie en het bereikbaarheidsregister (`Reach` in octaal: `377` betekent dat de laatste 8 polls in binair `11111111` allemaal succesvol waren):

```bash safe
chronyc sources -v
chronyc tracking
```

```text output
MS Name/IP address         Stratum Poll Reach LastRx Last sample
===============================================================================
^* ntp1.nl.net                   1   6   377    24    +84us[ +102us] +/- 4120us
^+ ntp2.nl.net                   1   6   377    22   -115us[ -115us] +/- 4850us
^+ time01.isp.example            2   6   377    25   +210us[ +210us] +/- 8900us
^+ time02.isp.example            2   6   377    21   -190us[ -190us] +/- 9200us

Reference ID    : C14FEE06 (ntp1.nl.net)
Stratum         : 2
System time     : 0.000018412 seconds fast of NTP time
Leap status     : Normal
```

Het symbool `^*` markeert de gekozen primaire bron, `^+` zijn gecombineerde back-upkandidaten en `^?` of `Reach 0` duidt op een onbereikbare server of firewallblokkade op UDP 123.

## Veelvoorkomende fouten

- **Slechts twee NTP-servers configureren:** Wanneer één van de twee tijdservers begint af te wijken, kan NTP wiskundig niet bepalen welke klok gelijk heeft, waardoor betrouwbare foutdetectie wegvalt.
- **Alle interne werkstations rechtstreeks naar publieke NTP-pools sturen:** Dit vergroot het aanvalsoppervlak op de firewall en veroorzaakt onderlinge klokverschillen als de internetlijn uitvalt; laat clients altijd synchroniseren met eigen interne Stratum 2/3-servers.
- **Harde tijdsprongen (`step`) uitvoeren op productiedatabases:** Terugspringende tijd breekt transactievolgorde; laat `chrony` afwijkingen geleidelijk bijsturen (*slewing*), behalve tijdens de eerste opstart (`makestep 1.0 3`).
- **Tijdzone verwarren met NTP-tijd:** NTP en PTP transporteren uitsluitend UTC; een afwijking van exact 1 of 2 uur ligt aan de lokale OS-tijdzone (`timedatectl`), niet aan de NTP-synchronisatie.

## Controle achteraf

Controleer op zowel Linux als Windows of de synchronisatiestatus actief is en het stratum-getal klopt:

```powershell safe
w32tm /query /status
w32tm /stripchart /computer:10.20.10.5 /dataonly /samples:3
```
---
id: syslog-protocol-facilities-severities
title: Syslog-protocol, facilities, severities en centrale logforwarding
category: netwerken
subcategory: monitoring-en-logging
description: Begrijp de opbouw van Syslog (RFC 3164 en RFC 5424), bereken PRI-waarden uit facility en severity en richt betrouwbare centrale logverzameling in.
kind: reference
platform: Linux
difficulty: gemiddeld
tech: [Syslog, rsyslog, TLS, Cisco IOS]
tags: [syslog, rfc 5424, rfc 3164, facility, severity, pri waarde, rsyslog, udp 514, tcp 6514, centrale logging, siem, log forwarding]
wp: [B1-K2-W1, P2-K2-W1, P2-K2-W2]
related: [ntp-stratum-chrony-ptp-tijdsynchronisatie, firewall-zones-dmz-stateful-nat, wireshark-tcpdump-filters, osi-en-tcpip-model]
status: official
errorcodes: []
source: RFC 5424 The Syslog Protocol en rsyslog Documentation | https://datatracker.ietf.org | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Switches, firewalls, wifi-controllers en Linux-servers genereren continu logregels over poortstatus, inlogpogingen en systeemfouten. Wanneer een apparaat crasht of wordt gecompromitteerd, gaan lokale logs in het werkgeheugen verloren. Met het Syslog-protocol stuur je deze meldingen real-time naar een centrale logserver of SIEM. Dit referentieartikel legt de protocolversies, de `PRI`-berekening, de acht severities en betrouwbare transportkeuzes uit.

## Protocolversies, Facilities en Severities

Syslog kent twee veelgebruikte standaarden en drie transportmodi:

- **RFC 3164 (BSD-syslog):** Oudere indeling met lokale tijdstempel zonder jaar of tijdzone (`Dec  1 23:10:05 SW-CORE-01 ...`).
- **RFC 5424 (IETF-syslog):** Moderne standaard met ISO-8601 tijdstempel inclusief milliseconden en tijdzone, versienummer en gestructureerde metadata.
- **Transport:** UDP 514 (snel, maar geen ontvangstbevestiging en onversleuteld), TCP 514 (betrouwbaar met buffering) en TCP 6514 (RFC 5425 Syslog over TLS voor versleuteling).

Elke syslog-regel begint met een Priority-getal (`PRI`), berekend met de formule `PRI = (Facility * 8) + Severity`. Een bericht van `local0` (Facility 16) met niveau `Warning` (Severity 4) krijgt dus `PRI` `(16 * 8) + 4 = 132`.

### Overzicht van de 8 Syslog Severities

| Code | Naam | Sleutelwoord | Betekenis in de praktijk |
| --- | --- | --- | --- |
| 0 | Emergency | `emerg` | Systeem is volledig onbruikbaar (bijv. kernel panic, totale voedingsuitval) |
| 1 | Alert | `alert` | Direct ingrijpen vereist (bijv. primaire database-opslag corrupt, failover faalt) |
| 2 | Critical | `crit` | Kritieke conditie (bijv. hardwarefout in ventilator of RAID-controller) |
| 3 | Error | `err` | Foutconditie van een proces of interface die niet direct het hele systeem stopt |
| 4 | Warning | `warning` | Waarschuwing voor dreigend probleem (bijv. schijf voor 85% vol, hoge optische demping) |
| 5 | Notice | `notice` | Normale maar belangrijke gebeurtenis (bijv. link up/down, configuratiewijziging) |
| 6 | Informational | `info` | Reguliere operationele meldingen (bijv. geslaagde service-start of firewall-sessie) |
| 7 | Debug | `debug` | Gedetailleerde ontwikkelaars- en pakketinformatie voor foutopsporing |

Veelgebruikte facilities zijn `kern` (0), `user` (1), `daemon` (3), `auth` (4), `syslog` (5), `authpriv` (10), `cron` (9) en `local0` t/m `local7` (16 t/m 23, vrij toewijsbaar voor o.a. Cisco-switches en firewalls).

> [!VERIFIEER] Op Cisco IOS heet niveau 5 `notifications` en kun je voor verzending naar de logserver een andere drempel instellen (`logging trap informational`) dan voor de console (`logging console critical`).

### Centrale ontvangst en betrouwbare forwarding met rsyslog

Op centrale logserver `SRV-LOG-01` (`10.20.10.30`) schakel je TCP-ontvangst in en op clients configureer je een disk-assisted queue zodat er bij netwerkonderbreking geen logs verloren gaan:

```bash change admin
# Op een Linux-client (/etc/rsyslog.d/90-central.conf): stuur authpriv en warning+ door via TCP
cat << 'EOF' > /etc/rsyslog.d/90-central.conf
auth,authpriv.*;*.warning action(
    type="omfwd"
    target="10.20.10.30"
    port="514"
    protocol="tcp"
    queue.type="LinkedList"
    queue.filename="fwd_srv_log_01"
    queue.saveOnShutdown="on"
    action.resumeRetryCount="-1"
)
EOF

rsyslogd -N1 && systemctl restart rsyslog
```

Op een netwerkswitch stel je een vast bron-interface en facility `local7` in:

```text change
configure terminal
logging host 10.20.10.30 transport tcp port 514
logging source-interface Vlan10
logging facility local7
logging trap informational
service timestamps log datetime msec show-timezone
end
```

## Voorbeeld

Je verstuurt vanaf `SRV-WEB-01` een testbericht met facility `local0` en severity `err` en bekijkt de ontvangst op `SRV-LOG-01`:

```bash safe
logger -n 10.20.10.30 -P 514 -T -p local0.err -t BACKUP-JOB "Snapshot op volume /var/www mislukt (RC=28)"
```

Op `SRV-LOG-01` verschijnt de RFC 5424-regel inclusief `PRI` `131` (`16 * 8 + 3`):

```text output
<131>1 2026-12-01T23:12:44.518201+01:00 SRV-WEB-01.contoso.local BACKUP-JOB 4182 - - Snapshot op volume /var/www mislukt (RC=28)
```

## Veelvoorkomende fouten

- **Severity `debug` structureel doorsturen naar een SIEM:** Firewalls en switches genereren op niveau 7 duizenden berichten per seconde, wat schijven vult, CPU belast en SIEM-licentiekosten laat exploderen.
- **Alleen UDP 514 gebruiken voor beveiligingslogs (`authpriv`):** Bij congestie worden UDP-pakketten stilzwijgend gedropt én authenticatiedata gaat leesbaar over de lijn; gebruik TCP 6514 met TLS.
- **Geen `logging source-interface` op routers/switches instellen:** Berichten komen dan binnen vanaf wisselende VLAN- of uplink-IP-adressen, waardoor de logserver één switch als meerdere losse hosts registreert.
- **Ontbrekende NTP-synchronisatie op verzendende apparaten:** Zonder gelijklopende klokken en expliciete tijdzone staan gebeurtenissen van een incident door elkaar op de centrale server.

## Controle achteraf

Valideer de syntaxis van `rsyslog`, controleer of de TCP-socket luistert en verifieer dat testberichten landen:

```bash safe
rsyslogd -N1
ss -tulnp | grep -E ':(514|6514)\b'
tail -n 5 /var/log/syslog
```
---
id: nat64-dns64-dual-stack-ipv6-migratie
title: IPv6-migratie met Dual-Stack, DNS64, NAT64 en 464XLAT
category: netwerken
subcategory: ipv6-en-routing
description: Vergelijk IPv6-migratiestrategieën en configureer DNS64 en stateful NAT64 met het standaardprefix 64:ff9b::/96 om IPv4-bronnen bereikbaar te houden vanaf IPv6-only netwerken.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [IPv6, NAT64, DNS64, Jool, BIND9]
tags: [ipv6 migratie, dual stack, nat64, dns64, 464xlat, clat, plat, 64:ff9b::/96, ipv6-only, aaaa synthese, rfc 6146, rfc 6147]
wp: [P2-K1-W1, P2-K1-W2, B1-K1-W2]
related: [ipv6-basis, ipv6-subnetting-slaac-dhcpv6, dns-resolving-proces, firewall-zones-dmz-stateful-nat]
status: general
errorcodes: []
source: RFC 6146 Stateful NAT64 en RFC 6147 DNS64 | https://datatracker.ietf.org | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens de overgang van IPv4 naar IPv6 moeten moderne clients zowel IPv6- als legacy IPv4-diensten kunnen bereiken zonder dat beheerders eeuwig twee volledige protocolstacks hoeven te beveiligen. Waar *Dual-Stack* op elke interface zowel IPv4 als IPv6 draait, maakt de combinatie van **DNS64** en **NAT64** een puur *IPv6-only* toegangsnetwerk mogelijk dat toch transparant met IPv4-servers op het internet of in een legacy datacenter communiceert.

## Migratiemethoden en werking van het 64:ff9b::/96 prefix

Onderstaande tabel zet de gangbare transitiearchitecturen naast elkaar:

| Methode | Intern clientnetwerk | Beheerlast | Beperkingen en aandachtspunten |
| --- | --- | --- | --- |
| Dual-Stack | IPv4 + IPv6 parallel | Hoog (dubbele ACL's, DHCP, monitoring) | Verbruikt nog steeds schaarse IPv4-adressen per client |
| Tunneling (6in4 / IPsec) | IPv6 ingepakt in IPv4 | Gemiddeld | Lagere MTU (vaak 1480 bytes), extra fragmentatiekans |
| DNS64 + Stateful NAT64 | IPv6-only | Laag op access-laag | Werkt op naamresolutie; faalt bij hardgecodeerde IPv4-literals |
| 464XLAT (CLAT + PLAT) | IPv6-only met lokale CLAT | Laag (standaard in mobiel, Windows 11, macOS) | Lost ook hardgecodeerde IPv4-adressen op via lokale vertaling |

Bij DNS64 + NAT64 verlopen verzoeken in vier stappen rondom het Well-Known Prefix `64:ff9b::/96` (RFC 6052):

1. De IPv6-only client vraagt een `AAAA`-record op voor `legacy.contoso.com` bij de DNS64-resolver.
2. De DNS64-server ziet dat er géén `AAAA`-record bestaat, vraagt het `A`-record op (`198.51.100.25`, hexadecimaal `c633:6419`) en synthetiseert `64:ff9b::198.51.100.25` (`64:ff9b::c633:6419`).
3. De client stuurt zijn IPv6-pakket naar dat adres; routers sturen heel `64:ff9b::/96` naar de NAT64-gateway.
4. De stateful NAT64-gateway vertaalt de IPv6-header naar IPv4 met een eigen publiek of enterprise IPv4-pooladres en houdt de sessietabel bij.

> [!VERIFIEER] DNSSEC-validatie rechtstreeks op het eindstation (*validating stub resolver*) weigert gesynthetiseerde DNS64-antwoorden tenzij de client zelf DNS64-bewust is of validatie op de centrale DNS-resolver plaatsvindt (`break-dnssec no` in BIND).

### Configuratie van DNS64 (BIND9) en Stateful NAT64 (Jool op Linux)

In BIND9 voeg je binnen `named.conf.options` het `dns64`-blok toe voor clients in het IPv6-subnet `2001:db8:20:10::/64`:

```text change
options {
    directory "/var/cache/bind";
    dnssec-validation auto;

    dns64 64:ff9b::/96 {
        clients { 2001:db8:20:10::/64; };
        mapped { !10/8; !192.168/16; any; };
        exclude { 64:ff9b::/96; };
    };
};
```

Op de Linux NAT64-gateway (`GW-NAT64-01`) activeer je forwarding en richt je een Jool NAT64-instantie in:

```bash change admin
sysctl -w net.ipv6.conf.all.forwarding=1
sysctl -w net.ipv4.ip_forward=1

modprobe jool
jool instance add "enterprise-nat64" --netfilter --pool6 64:ff9b::/96
jool -i "enterprise-nat64" pool4 add --tcp 203.0.113.10 61001-65535
jool -i "enterprise-nat64" pool4 add --udp 203.0.113.10 61001-65535
jool -i "enterprise-nat64" pool4 add --icmp 203.0.113.10 1-65535
```

## Voorbeeld

Vanaf IPv6-only werkstation `CL-V6-01` (`2001:db8:20:10::55`) los je een IPv4-only host op en controleer je op `GW-NAT64-01` de actieve TCP-vertalingssessie:

```bash safe
dig +short AAAA legacy-api.contoso.com @2001:db8:20:10::53
jool -i "enterprise-nat64" session display --tcp --numeric
```

```text output
64:ff9b::c633:6419

--------------------------------- TCP ---------------------------------
Expires in     Remote6                          Local6                           Local4              Remote4
01:59:42.110   [2001:db8:20:10::55]#52418       [64:ff9b::198.51.100.25]#443     203.0.113.10#61204  198.51.100.25#443
```

## Veelvoorkomende fouten

- **Applicaties met hardgecodeerde IPv4-literals (bijv. `connect("198.51.100.25")`):** Omdat er geen DNS-query plaatsvindt, komt DNS64 nooit in actie; activeer hiervoor 464XLAT (CLAT) of adverteer DHCP-optie 108 / RA PREF64 (RFC 8781).
- **Vergeten de route voor `64:ff9b::/96` in OSPF3/BGP op te nemen:** Clients ontvangen dan wel het gesynthetiseerde IPv6-adres, maar de default gateway weet niet welke interne NAT64-box het prefix afhandelt.
- **Het Well-Known Prefix `64:ff9b::/96` naar het publieke internet routeren of gebruiken voor RFC 1918-bestemmingen zonder beleid:** RFC 6052 verbiedt het gebruik van `64:ff9b::/96` voor niet-globale IPv4-adressen op het open internet; gebruik voor interne RFC 1918-koppelingen zo nodig een eigen Network-Specific Prefix (NSP) of RFC 8215 (`64:ff9b:1::/48`).
- **ICMPv6 Packet Too Big blokkeren op de NAT64-grens:** Omdat de IPv6-header 20 bytes groter is dan de IPv4-header, breekt Path MTU Discovery direct als ICMPv6 type 2 wordt tegengehouden.

## Controle achteraf

Verifieer dat zowel native IPv6-doelen (zonder vertaling) als IPv4-only doelen (via `64:ff9b::/96`) bereikbaar zijn vanaf het client-VLAN:

```bash safe
dig +short AAAA ipv4only.arpa @2001:db8:20:10::53
curl -6 -I https://legacy-api.contoso.com
```
---
id: netwerk-tap-span-mirroring-verkeer-aftappen
title: Netwerkverkeer aftappen met SPAN, RSPAN, ERSPAN en fysieke TAPs
category: netwerken
subcategory: monitoring-en-logging
description: Kies en configureer de juiste methode voor pakketkopieën (SPAN, RSPAN, ERSPAN of hardware-TAP) voor IDS/NDR-sensoren en Wireshark-analyse.
kind: procedure
platform: Cisco IOS / Linux
difficulty: gemiddeld
tech: [SPAN, ERSPAN, Network TAP, tcpdump]
tags: [port mirroring, span, rspan, erspan, network tap, verkeer aftappen, ids sensor, ndr, promiscuous mode, pakketanalyse, gre inkapseling, wireshark]
wp: [B1-K2-W2, P2-K1-W2, P2-K2-W1]
related: [wireshark-tcpdump-filters, cable-testing-sfp-optics-ddm-diagnose, mtu-mss-fragmentatie-pmtud, osi-en-tcpip-model]
status: practice
errorcodes: []
source: Cisco Catalyst Switched Port Analyzer Configuration Guide | https://www.cisco.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een moderne netwerkswitch ziet een host alleen broadcast-, multicast- en zijn eigen unicast-frames. Wanneer je een Intrusion Detection System (IDS zoals Suricata/Zeek), een Network Detection & Response (NDR) sensor of een beheerlaptop met Wireshark wilt aansluiten om problemen of aanvallen te onderzoeken, moet je verkeer gecontroleerd kopiëren. Dit artikel helpt kiezen tussen softwarematige switch-mirroring (SPAN, RSPAN, ERSPAN) en een fysieke Network TAP, inclusief de benodigde switch- en Linux-capture-instellingen.

## Vergelijking van aftapmethoden

Onderstaande tabel toont de technische verschillen tussen switch-gebaseerde mirroring en een dedicated hardware-TAP:

| Kenmerk | Lokale SPAN | RSPAN (Remote SPAN) | ERSPAN (Encapsulated) | Fysieke Network TAP |
| --- | --- | --- | --- | --- |
| Transport van kopie | Zelfde fysieke switch | Speciaal Layer-2 RSPAN-VLAN over trunks | Gerouteerd via IP met GRE-tunnel | Passieve optische splitter of actieve koper-TAP |
| Gedrag bij microbursts | Dropt SPAN-frames ten gunste van productieverkeer | Kan trunk-bandbreedte verzadigen | Voegt GRE+IP-overhead toe (MTU-aandacht) | 100% kopie zonder switch-CPU of bufferdrops |
| Fysieke CRC-fouten zichtbaar | Nee (switch dropt corrupte frames vooraf) | Nee | Nee | Ja (cruciaal bij laag-1/2 diagnose) |
| Full-duplex verzadiging | 2x 1 Gbps past niet op 1x 1 Gbps SPAN-poort | Zelfde beperking op doelpoort | Bandbreedtelimiet van WAN/core | Aggregation-TAP of 2 losse RX-capturepoorten |

> [!VERIFIEER] Het maximum aantal gelijktijdige SPAN-sessies en de beschikbaarheid van ERSPAN hangen sterk af van de switch-ASIC en licentie (bijv. Cisco Catalyst Advantage vs. Essentials, Aruba CX `mirror session` of HP ProCurve `monitor`).

### Lokale SPAN en ERSPAN configureren op een switch

Stel dat je het uplinkverkeer op `GigabitEthernet1/0/1` van switch `SW-ACC-02` wilt spiegelen naar een lokale IDS-sensor op `GigabitEthernet1/0/48`:

```text change
configure terminal
! Maak de doelpoort zuiver passief zonder STP of regulier switchingverkeer
interface GigabitEthernet1/0/48
 description IDS-CAPTURE-SENSOR-NIC2
 switchport mode access
 spanning-tree bpdufilter enable
 no cdp enable

exit
monitor session 1 source interface GigabitEthernet1/0/1 both
monitor session 1 destination interface GigabitEthernet1/0/48
end
```

Ligt de analyse-server `SRV-NDR-01` (`10.20.99.50`) in een ander gerouteerd datacenter-subnet, gebruik dan ERSPAN:

```text change
configure terminal
monitor session 2 type erspan-source
 source interface GigabitEthernet1/0/1 both
 no shutdown
 destination
  erspan-id 102
  ip address 10.20.99.50
  origin ip address 10.20.10.2
end
```

### Capture-interface voorbereiden op de Linux-sensor

De opvang-NIC op een Linux-sensor heeft géén IP-adres nodig, moet in `promiscuous` mode staan en hardware-offloads (`GRO`/`LRO`) moeten uitstaan zodat het IDS exacte pakketgroottes ziet:

```bash change admin
ip link set dev ens224 up promisc on
ip addr flush dev ens224
ethtool -K ens224 gro off lro off rxvlan off
```

## Voorbeeld

Je controleert op `SW-ACC-02` de actieve SPAN-sessie en verifieert op sensor `SRV-IDS-01` met `tcpdump` of zowel inkomend als uitgaand verkeer van `10.20.10.0/24` inclusief 802.1Q VLAN-tags binnenkomt:

```text safe
show monitor session 1
```

```text output
Session 1
---------
Type                   : Local Session
Source Ports           :
    Both               : Gi1/0/1
Destination Ports      : Gi1/0/48
    Encapsulation      : Native
          Ingress      : Disabled
```

Op `SRV-IDS-01` toont een korte capture het gespiegelde verkeer:

```text output
23:14:02.114820 00:50:56:9a:12:04 > d4:bed9:44:10:01, ethertype 802.1Q (0x8100), vlan 20, IPv4, 10.20.20.15.54122 > 10.20.10.10.443: Flags [S], length 0
23:14:02.115109 d4:bed9:44:10:01 > 00:50:56:9a:12:04, ethertype 802.1Q (0x8100), vlan 20, IPv4, 10.20.10.10.443 > 10.20.20.15.54122: Flags [S.], length 0
```

## Veelvoorkomende fouten

- **Oversubscription van de SPAN-doelpoort:** Een 1 Gbps full-duplex bronpoort kan gelijktijdig 1 Gbps RX + 1 Gbps TX (= 2 Gbps totaal) verwerken; spiegel altijd naar een snellere doelpoort (bijv. 10 Gbps SFP+) of filter op richting/VLAN.
- **Hele VLAN's in `both`-richting spiegelen:** Verkeer tussen twee hosts in hetzelfde VLAN wordt dan tweemaal gekopieerd (bij binnenkomst op bronpoort A én bij uitgang op bronpoort B), wat valse TCP-retransmissies in Wireshark toont; gebruik `rx` bij VLAN-SPAN.
- **In virtuele switches (VMware vSwitch / Hyper-V) Promiscuous Mode vergeten:** Zonder expliciet toestaan van *Promiscuous Mode* op de specifieke capture-portgroup blokkeert de hypervisor al het gespiegelde verkeer voor de sensor-VM.
- **ERSPAN zonder verhoogde MTU op het transportpad:** GRE + ERSPAN-headers voegen 50 bytes toe; zonder jumbo frames worden pakketten van 1500 bytes gefragmenteerd onderweg naar de collector.

## Controle achteraf

Controleer op zowel de switch-doelpoort als de Linux-sensor of pakkettellers oplopen zonder `output drops` of `rx_missed_errors`:

```bash safe
ip -s link show dev ens224
```
---
id: cable-testing-sfp-optics-ddm-diagnose
title: Bekabeling testen (TDR) en glasvezel SFP/SFP+ DDM/DOM-diagnose
category: netwerken
subcategory: fysieke-laag
description: Voer laag-1 foutopsporing uit op koperbekabeling met TDR en analyseer optische SFP/SFP+-transceivers via Digital Optical Monitoring (DDM/DOM) en dBm-dempingsbudgetten.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [TDR, SFP+, Glasvezel, DDM/DOM, Ethernet]
tags: [cable testing, tdr, sfp, sfp+, qsfp, ddm, dom, dbm, tx power, rx power, glasvezel demping, crc errors, singlemode, multimode]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W3]
related: [poe-bekabeling-utp-glasvezel, osi-en-tcpip-model, etherchannel-lacp-link-aggregation, netwerk-tap-span-mirroring-verkeer-aftappen]
status: practice
errorcodes: []
source: SFF-8472 Diagnostic Monitoring Interface for Optical Transceivers | https://www.snia.org | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Onverklaarbare packet loss, flappende uplinks, halvering van de linksnelheid (1000 Mbps valt terug naar 100 Mbps) en oplopende `CRC`/`FCS`-fouten hebben vaak hun oorzaak op OSI-laag 1. Voordat je met een losse kabeltester naar een patchkast loopt, kun je vanaf afstand via de switch of Linux-server zowel koperkabels doormeten met **TDR** (Time Domain Reflectometry) als het lichtniveau van glasvezelmodules uitlezen via **DDM/DOM** (Digital Diagnostics / Optical Monitoring).

## Optische transceivers en DDM/DOM-referentiewaarden

Let bij glasvezel strikt op de match van golflengte, vezeltype en connector aan beide zijden van het pad:

| Standaard | Vezeltype | Golflengte | Max. afstand | Typisch TX-bereik (dBm) | Gezond RX-bereik / Gevoeligheid |
| --- | --- | --- | --- | --- | --- |
| 10GBASE-SR | Multimode (OM3 / OM4) | 850 nm | 300 m / 400 m | -7,3 tot -1,0 dBm | -1,0 tot -9,9 dBm (alarm onder ~ -11 dBm) |
| 10GBASE-LR | Singlemode (OS2) | 1310 nm | 10 km | -8,2 tot +0,5 dBm | +0,5 tot -14,4 dBm |
| 10GBASE-ER | Singlemode (OS2) | 1550 nm | 40 km | -4,7 tot +4,0 dBm | -1,0 tot -15,8 dBm (gebruik verzwakker op korte patch!) |
| 1000BASE-SX | Multimode (OM2 / OM3) | 850 nm | 550 m | -9,5 tot -4,0 dBm | 0,0 tot -17,0 dBm |

Het **link-loss** (totale demping in dB) bereken je met `TX Power (zender A) - RX Power (ontvanger B)`. Elke LC/SC-koppelbus kost circa 0,3 tot 0,5 dB, een las circa 0,1 dB en OS2-vezel circa 0,35 dB/km. Zie je bijvoorbeeld `-2,5 dBm` zendvermogen aan kant A en `-9,8 dBm` ontvangst op een korte patch van 15 meter aan kant B, dan verlies je 7,3 dB door vuil op het ferrule-uiteinde, een te krappe buigstraal of een mismatch (MM-patchkabel op SM-trunk).

> [!VERIFIEER] Commando's voor TDR en DOM verschillen per fabrikant: Cisco gebruikt `test cable-diagnostics tdr` en `show interfaces transceiver detail`, Aruba CX gebruikt `diagnostics cable-test` en `show interface dom`, en Linux gebruikt `ethtool --cable-test` en `ethtool -m`.

### Diagnosecommando's op Switch en Linux

Voer eerst een TDR-meting uit op een verdachte UTP-poort (let op: de link gaat tijdens de puls enkele seconden down!) of lees verliesvrij de SFP+-telemetrie uit:

```text safe
! Controleer op een switch de optische waarden en foutdrempels van uplink Te1/1/1
show interfaces TenGigabitEthernet1/1/1 transceiver detail
show interfaces TenGigabitEthernet1/1/1 counters errors
```

Op een Linux-hypervisor of router met 10GbE SFP+-netwerkkaart lees je de SFF-8472 EEPROM rechtstreeks uit:

```bash safe
# Lees temperatuur, spanning, bias-stroom, TX dBm en RX dBm van SFP+-interface ens1f0
ethtool -m ens1f0
```

## Voorbeeld

Gebruikers achter access-switch `SW-VERD2-01` klagen over trage bestandsoverdracht. Je controleert koperpoort `Gi1/0/14` met TDR en inspecteert tegelijk glasvezeluplink `Te1/1/2` naar `SW-CORE-01`:

```text change
test cable-diagnostics tdr interface GigabitEthernet1/0/14
```

Na enkele seconden bekijk je zowel het TDR-resultaat als het DDM-overzicht:

```text output
SW-VERD2-01# show cable-diagnostics tdr interface GigabitEthernet1/0/14
Interface   Speed Local pair Pair length        Remote pair Pair status
----------- ----- ---------- ------------------ ----------- --------------------
Gi1/0/14    100M  Pair A     42   +/- 2  meters Pair B      Normal
                  Pair B     42   +/- 2  meters Pair A      Normal
                  Pair C     18   +/- 2  meters N/A         Open
                  Pair D     42   +/- 2  meters Pair D      Normal

SW-VERD2-01# show interfaces TenGigabitEthernet1/1/2 transceiver
ITU Channel not available (Wavelength not available),
Transceiver is internally calibrated.
mA: milliamperes, dBm: decibels (milliwatts), NA or N/A: not applicable.
++ : high alarm, +  : high warning, -  : low warning, -- : low alarm.
Port       Temp   Voltage  Current   Tx Power  Rx Power
           (Celsius) (Volts)  (mA)   (dBm)     (dBm)
---------  ------ -------  --------  --------  --------
Te1/1/2      38.4    3.29      6.12     -2.41   -13.85 --
```

Uit de output zie je twee duidelijke laag-1 fouten: op `Gi1/0/14` is aderpaar C op circa 18 meter onderbroken (`Open`), waardoor Gigabit Ethernet terugvalt op 100 Mbps (dat alleen paren A en B gebruikt). Op glasvezelpoort `Te1/1/2` staat een low-alarm (`--`) op `Rx Power` (`-13.85 dBm`), duidend op een vervuilde connector of geknikte patchkabel.

## Veelvoorkomende fouten

- **Long-range optiek (`ER`/`ZR`) zonder optische verzwakker direct doorpatchen:** Bij een korte testpatch overstuurt het hoge zendvermogen (+2 tot +4 dBm) de gevoelige fotodiode aan de overkant, wat permanente schade aan de ontvanger veroorzaakt.
- **Stofkapjes weglaten of vezeluiteinden op de gok schoonblazen:** Huidvet en vocht verbranden op 10G/25G-lasers en geven meerdere dB demping; reinig altijd droog met een speciale One-Click glasvezelcleaner (*inspect-clean-inspect*).
- **RX Power `-40.0 dBm` interpreteren als "een beetje zwak licht":** `-40 dBm` is de ondergrens van de sensor (0,0001 mW) en betekent *totaal geen lichtontvangst* — bijna altijd een gekruiste TX/RX-duplexvezel (polariteit A-B omdraaien) of een uitgeschakelde remote poort.
- **Niet-gecodeerde third-party SFP's plaatsen zonder vendor-check:** Sommige switches zetten de poort in `err-disabled (gbic-invalid)` tenzij je een compatibel gecodeerde module gebruikt.

## Controle achteraf

Controleer na het opnieuw afmonteren van de wandcontactdoos of het reinigen van de LC-patchkabel of het RX-vermogen binnen de groene marge ligt en de foutentellers na `clear counters` op `0` blijven staan:

```text safe
show interfaces TenGigabitEthernet1/1/2 transceiver
show interfaces GigabitEthernet1/0/14 status
```