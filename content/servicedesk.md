---
id: dns-werkt-niet-diagnosepad
title: DNS werkt niet: diagnosepad
category: servicedesk
subcategory: Netwerkstoringen
description: Stapsgewijs diagnosepad voor een client die namen niet kan omzetten naar IP-adressen, van ping op IP-adres tot de DNS-service op de server.
kind: troubleshooting
platform: Windows 10/11
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: beginner
tech: [CMD, PowerShell, DNS, TCP/IP]
tags: [dns werkt niet, dns, naamresolutie, name resolution, website niet gevonden, server niet gevonden, nslookup, flushdns, hosts-bestand, dns server, dns probleem, kan naam niet omzetten, DNS_PROBE_FINISHED_NXDOMAIN, resolve-dnsname]
wp: [B1-K1-W1, B1-K1-W2, B1-K2-W2]
related: [geen-internet-diagnosepad, dhcp-probleem-169-254-diagnosepad, aanmelden-domeinverbinding-diagnosepad, logs-verzamelen-interpreteren, oplossing-documenteren-escaleren, dns-cache-legen-windows, nslookup-dig, dns-server-zones-records]
rights: Diagnose zonder verhoogde rechten; Administrator nodig voor wijzigen van het hosts-bestand, adapter herstarten en de DNS-service op de server
status: official
errorcodes: [DNS_PROBE_FINISHED_NXDOMAIN, NXDOMAIN, SERVFAIL]
source: nslookup | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/nslookup | official | Windows Server documentatie, niet live gecontroleerd (2026-12)
source: ipconfig | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/ipconfig | official | Windows Server documentatie, niet live gecontroleerd (2026-12)
source: Resolve-DnsName | https://learn.microsoft.com/en-us/powershell/module/dnsclient/resolve-dnsname | official | PowerShell-documentatie, niet live gecontroleerd (2026-12)
source: Clear-DnsClientCache | https://learn.microsoft.com/en-us/powershell/module/dnsclient/clear-dnsclientcache | official | PowerShell-documentatie, niet live gecontroleerd (2026-12)
---
## Doel

Vaststellen waar de naamresolutie misgaat: bij de client, bij de verbinding naar de DNS-server of bij de DNS-server zelf. De kern is steeds hetzelfde onderscheid: werkt het netwerk op IP-niveau wel, maar lukt het omzetten van een naam niet?

## Wanneer gebruik je dit?

- Een gebruiker meldt "internet werkt niet" of "de server is niet te vinden", terwijl andere zaken (Teams, mail via een bestaande verbinding) soms nog werken.
- De browser toont `DNS_PROBE_FINISHED_NXDOMAIN` of "Deze site is niet bereikbaar".
- `ping servernaam` geeft "Ping request could not find host" (Nederlandse Windows: melding over het niet kunnen vinden van de host).
- Een netwerkshare of intranetsite werkt op IP-adres wel, maar op naam niet.

## Commando's

Alles hieronder is alleen lezen, behalve de blokken die als wijzigend gemarkeerd zijn.

```cmd safe
ping 1.1.1.1
ping intranet.contoso.local
nslookup intranet.contoso.local
ipconfig /all
```

Controleer expliciet welke DNS-server een client gebruikt en vraag die server rechtstreeks:

```powershell safe
Get-DnsClientServerAddress -AddressFamily IPv4
Resolve-DnsName -Name intranet.contoso.local -Server 10.10.1.10 -Type A -DnsOnly
Test-NetConnection -ComputerName 10.10.1.10 -Port 53
```

Cache legen en opnieuw proberen (wijzigt alleen de lokale DNS-cache):

```cmd change
ipconfig /flushdns
```

```powershell change
Clear-DnsClientCache
```

Hosts-bestand bekijken (alleen lezen):

```powershell safe
Get-Content C:\Windows\System32\drivers\etc\hosts
```

DNS-service op de server controleren:

```powershell safe admin
Get-Service -Name DNS
Get-DnsServerZone
```

## Diagnosepad

Werk de stappen in volgorde af en noteer na elke stap wat je zag.

1. **Ping een extern IP-adres**: `ping 1.1.1.1`. Lukt dit? Ja -> ga naar stap 2. Nee -> het is geen DNS-probleem maar een netwerkprobleem: ga naar het artikel over geen internet.
2. **Ping de naam**: `ping intranet.contoso.local` (of een publieke naam). Lukt dit? Ja -> DNS werkt; zoek de oorzaak elders (proxy, applicatie, firewall). Nee, met de melding dat de host niet gevonden wordt -> ga naar stap 3.
3. **Gebruik nslookup**: `nslookup intranet.contoso.local`. Krijg je een IP-adres terug? Ja (nslookup werkt maar ping op naam niet) -> de oorzaak zit lokaal: ga naar stap 7 (hosts-bestand) en daarna stap 5. Nee -> ga naar stap 4.
4. **Controleer de DNS-server in `ipconfig /all`**: staat er een DNS-server en is dat de verwachte? Een leeg veld, een 169.254-adres of een verkeerd adres is de oorzaak: haal het juiste adres via DHCP (artikel over DHCP) of corrigeer het. Klopt de DNS-server? Ja -> ga naar stap 5. Nee -> corrigeer en test opnieuw vanaf stap 2.
5. **Leeg de DNS-cache**: `ipconfig /flushdns` en probeer opnieuw `ping` op de naam. Lukt het nu? Ja -> klaar, ga naar Controle achteraf. Nee -> ga naar stap 6.
6. **Test een andere DNS-server**: `nslookup intranet.contoso.local 10.10.1.11` (tweede DC) of voor een publieke naam `nslookup www.example.com 1.1.1.1`. Antwoordt de andere server wel? Ja -> de eerste DNS-server is defect of onbereikbaar: ga naar stap 8. Nee -> controleer met `Test-NetConnection -Port 53` of poort 53 bereikbaar is; is die geblokkeerd of bestaat de naam niet, escaleer dan met je bevindingen.
7. **Controleer het hosts-bestand**: staat er een regel voor de betreffende naam met een oud of fout IP-adres? Ja -> verwijder of corrigeer de regel (Administrator), ga naar stap 5. Nee -> kijk naar VPN-software, zoekachtervoegsels (DNS suffix) en proxy-instellingen.
8. **Controleer de DNS-service op de server**: draait `DNS`? Nee -> start de service en bekijk waarom hij stopte in het logboek "DNS Server". Ja -> controleer of de zone en het record bestaan en of forwarders bereikbaar zijn; kom je er niet uit, escaleer naar de serverbeheerder.

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `nslookup naam server` | Vraagt een specifieke DNS-server; zonder server wordt de eerste DNS-server van de adapter gebruikt |
| `Resolve-DnsName -Server` | Stuurt de query naar een opgegeven DNS-server |
| `-DnsOnly` | Gebruikt alleen DNS-queries, dus geen LLMNR of NetBIOS |
| `-Type A` | Vraagt een IPv4-adresrecord |
| `Test-NetConnection -Port 53` | Controleert of een TCP-verbinding op poort 53 lukt |

## Voorbeeld

Een laptop op kantoor kan `intranet.contoso.local` niet openen. `ping 1.1.1.1` lukt, `ping intranet.contoso.local` niet.

```text output
C:\> nslookup intranet.contoso.local
Server:  UnKnown
Address:  10.10.1.10

DNS request timed out.
    timeout was 2 seconds.
*** Request to UnKnown timed out
```

De DNS-server op 10.10.1.10 reageert niet. Test met de tweede server:

```text output
C:\> nslookup intranet.contoso.local 10.10.1.11
Server:  dc02.contoso.local
Address:  10.10.1.11

Name:    intranet.contoso.local
Address:  10.10.1.20
```

Conclusie: dc01 reageert niet op DNS (stap 8), de client moet voorlopig de tweede DNS-server gebruiken.

## Verwachte uitvoer

- Succes: `nslookup` toont `Name:` en `Address:` van de opgevraagde naam. Staat er "Non-authoritative answer:", dan komt het antwoord uit de cache van de DNS-server; dat is normaal.
- "Server: UnKnown" betekent alleen dat er geen reverse-record (PTR) voor de DNS-server is; dat is niet de fout zelf.
- `Non-existent domain` (NXDOMAIN): de server antwoordt, maar de naam bestaat daar niet. Controleer spelling, DNS-achtervoegsel en of de zone het record bevat.
- `Server failed` (SERVFAIL): de DNS-server kon de vraag niet beantwoorden, bijvoorbeeld door een defecte forwarder.

## Veelvoorkomende fouten

- **Ping blokkeert, DNS werkt wel**: sommige hosts beantwoorden geen ICMP. Beoordeel DNS altijd met `nslookup` of `Resolve-DnsName`, niet alleen met ping.
- **nslookup werkt, browser niet**: `nslookup` gebruikt zijn eigen resolver en negeert het hosts-bestand. De browser gebruikt de Windows-resolver, dus kijk naar het hosts-bestand, de cache en proxy.
- **Buiten het kantoor een interne naam**: zonder VPN kunnen interne namen niet opgelost worden; dit is geen storing.
- **Als tweede DNS-server een publieke server**: clients op een domein horen alleen de domein-DNS-servers te gebruiken, anders mislukken interne namen willekeurig. Zie het artikel over aanmelden en domeinverbinding.

## Controle achteraf

- `nslookup` en `ping` op de naam geven het verwachte IP-adres.
- Open de betreffende site of share op naam.
- Vraag de gebruiker de oorspronkelijke handeling te herhalen en leg het resultaat vast in het ticket.

## Waarschuwingen

> [!WAARSCHUWING] Herstart de DNS-service op een server alleen in overleg met de serverbeheerder: alle clients die deze server gebruiken verliezen even naamresolutie.

> [!TIP] Noteer bij elke stap het exacte antwoord van het commando in het ticket. Dat maakt escaleren sneller.

> [!INFO] Het hosts-bestand heeft voorrang op DNS. Een oude regel daarin geeft het gedrag "bij mij werkt het niet, bij een collega wel".
---
id: geen-internet-diagnosepad
title: Geen internet of netwerk: diagnosepad
category: servicedesk
subcategory: Netwerkstoringen
description: Lagenaanpak voor een gebruiker zonder internet: eerst fysieke verbinding en IP-configuratie, dan gateway, dan buiten het lokale netwerk.
kind: troubleshooting
platform: Windows 10/11
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: beginner
tech: [CMD, PowerShell, TCP/IP, Netwerkadapter]
tags: [geen internet, geen netwerk, netwerk werkt niet, internet werkt niet, gateway, ping, tracert, proxy, netwerkadapter, no internet, network down, geen verbinding, tcp/ip]
wp: [B1-K1-W1, B1-K1-W2, B1-K2-W2]
related: [dns-werkt-niet-diagnosepad, dhcp-probleem-169-254-diagnosepad, wifi-problemen-diagnosepad, vpn-problemen-diagnosepad, oplossing-documenteren-escaleren, netwerk-geen-verbinding-troubleshooting, ping-tracert-pathping-traceroute, ipconfig-ip-configuratie]
rights: Diagnose zonder verhoogde rechten; Administrator nodig voor adapter resetten en winsock reset
status: official
errorcodes: [Request timed out, Destination host unreachable, General failure]
source: ping | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/ping | official | Windows Server documentatie, niet live gecontroleerd (2026-12)
source: Test-NetConnection | https://learn.microsoft.com/en-us/powershell/module/nettcpip/test-netconnection | official | PowerShell-documentatie, niet live gecontroleerd (2026-12)
source: tracert | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/tracert | official | Windows Server documentatie, niet live gecontroleerd (2026-12)
---
## Doel

Snel bepalen op welke laag een netwerkstoring zit: de eigen adapter, de lokale verbinding, de gateway of verder weg. Werk van dichtbij naar ver weg; zo sluit je elke stap uit voordat je de volgende doet.

## Wanneer gebruik je dit?

- Gebruiker meldt dat er geen internet is, of dat het netwerkicoon een uitroepteken of een globe met kruis toont.
- Het ene device heeft geen verbinding, de rest van de afdeling wel (of juist niet).
- Er is verbinding met het lokale netwerk maar niet met internet.

## Commando's

```cmd safe
ipconfig /all
ping 127.0.0.1
ping 10.10.1.1
ping 1.1.1.1
ping www.example.com
tracert -d 1.1.1.1
```

```powershell safe
Get-NetAdapter
Get-NetIPConfiguration
Get-NetRoute -DestinationPrefix 0.0.0.0/0
Test-NetConnection -ComputerName 1.1.1.1
Test-NetConnection -ComputerName www.example.com -Port 443
```

Proxy-instellingen bekijken:

```cmd safe
netsh winhttp show proxy
```

```powershell safe
Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings' | Select-Object ProxyEnable, ProxyServer, AutoConfigURL
```

Adapter uit- en inschakelen (wijzigt de netwerkverbinding; de gebruiker verliest kort verbinding):

```powershell change admin
Restart-NetAdapter -Name "Ethernet"
```

Winsock en IP-stack terugzetten, alleen als laatste redmiddel en met herstart:

```cmd danger admin
netsh winsock reset
```

## Diagnosepad

1. **Fysieke laag**: is de kabel aangesloten, brandt het lampje op de poort, staat Wi-Fi aan en vliegtuigmodus uit? Is `Get-NetAdapter` status `Up`? Ja -> ga naar stap 2. Nee -> kabel, poort, dockingstation of wlan-schakelaar controleren; bij Wi-Fi het artikel over Wi-Fi-problemen volgen.
2. **IP-configuratie**: kijk in `ipconfig /all`. Heeft de adapter een geldig IPv4-adres en gateway? Een adres dat begint met 169.254 wijst op een mislukte DHCP: ga naar het DHCP-artikel. Geldig adres? Ja -> ga naar stap 3. Nee -> ga naar het DHCP-artikel.
3. **Eigen stack**: `ping 127.0.0.1`. Lukt dit? Ja -> ga naar stap 4. Nee -> de netwerkstack is beschadigd of de firewall/beveiligingssoftware blokkeert; start op met een herstart en overweeg `netsh winsock reset` (stap 9).
4. **Gateway**: `ping 10.10.1.1` (het adres van de standaardgateway uit stap 2). Lukt dit? Ja -> ga naar stap 5. Nee -> probleem op het lokale netwerk: controleer of andere devices op hetzelfde subnet wel antwoord krijgen, controleer het switchpoort-/VLAN-pad, en escaleer naar netwerkbeheer als meerdere gebruikers geraakt zijn.
5. **Buiten het lokale netwerk op IP**: `ping 1.1.1.1`. Lukt dit? Ja -> ga naar stap 6. Nee -> `tracert -d 1.1.1.1` en kijk bij welke hop het stopt; ligt dat bij de gateway of de internetverbinding, escaleer naar netwerkbeheer of de provider.
6. **Naamresolutie**: `ping www.example.com`. Lukt dit? Ja -> ga naar stap 7. Nee -> volg het DNS-diagnosepad.
7. **Poort 443**: `Test-NetConnection -ComputerName www.example.com -Port 443` geeft `TcpTestSucceeded : True`? Ja -> ga naar stap 8. Nee -> firewall of beveiligingssoftware blokkeert uitgaand verkeer; escaleer.
8. **Proxy**: wijst `netsh winhttp show proxy` of de gebruikersinstelling naar een proxy die niet (meer) bestaat? Ja -> zet de proxy uit of op automatisch volgens beleid. Nee -> kijk in de browser, VPN-client of een eventuele captive portal (Wi-Fi van gasten).
9. **Laatste redmiddel**: `netsh winsock reset` en herstart. Is het daarna opgelost? Ja -> noteer dat de stack was beschadigd. Nee -> escaleer.

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `ping -n 4 doel` | Verstuurt 4 echoverzoeken in plaats van de standaardhoeveelheid |
| `tracert -d` | Toont hops zonder namen op te lossen; sneller en geen DNS nodig |
| `Test-NetConnection -Port 443` | Test een TCP-verbinding op een poort |
| `Get-NetRoute -DestinationPrefix 0.0.0.0/0` | Toont de standaardroute (default gateway) |

## Voorbeeld

```text output
C:\> ping 10.10.1.1

Pinging 10.10.1.1 with 32 bytes of data:
Reply from 10.10.1.1: bytes=32 time=1ms TTL=64
Reply from 10.10.1.1: bytes=32 time=1ms TTL=64

C:\> ping 1.1.1.1

Pinging 1.1.1.1 with 32 bytes of data:
Request timed out.
Request timed out.
```

De gateway antwoordt, de verbinding naar buiten niet: het probleem ligt achter de gateway. Doe `tracert -d 1.1.1.1` en geef het resultaat mee bij de escalatie.

## Verwachte uitvoer

- `Reply from ...` betekent dat het doel antwoordt.
- `Request timed out.` betekent dat er geen antwoord kwam (doel uit, bereikt niet, of ICMP geblokkeerd).
- `Destination host unreachable.` komt van de lokale of een tussenliggende router: er is geen route naar het doel.
- `General failure.` wijst vaak op een adapter zonder IP of een beschadigde stack.
- Nederlandse Windows toont deze meldingen in het Nederlands (bijvoorbeeld "Time-out voor aanvraag").

## Veelvoorkomende fouten

- Ping naar een extern IP lukt niet, maar internet werkt wel: ICMP wordt geblokkeerd. Toets daarom ook met `Test-NetConnection -Port 443`.
- Wifi-icoon toont "Geen internettoegang" terwijl alles werkt: de detectie van Windows faalt, bijvoorbeeld door een proxy of firewall. [!VERIFIEER] controleer de exacte testsite die Windows gebruikt voordat je dit in het ticket als oorzaak noteert.
- Alleen een externe naam faalt: dat is DNS, niet het netwerk.

## Controle achteraf

- `ping 1.1.1.1`, `ping www.example.com` en een echte HTTPS-site in de browser werken.
- Gebruiker bevestigt dat de applicatie werkt waarvoor hij de melding deed.

## Waarschuwingen

> [!WAARSCHUWING] `netsh winsock reset` verwijdert aanpassingen van VPN-, proxy- en beveiligingssoftware op winsock-niveau en vereist een herstart. Gebruik het pas als eenvoudiger stappen niets opleverden.

> [!TIP] Meerdere gebruikers zonder verbinding tegelijk? Stop met individuele diagnose en escaleer direct als incident met impact.
---
id: dhcp-probleem-169-254-diagnosepad
title: DHCP-probleem: IP-adres 169.254.x.x
category: servicedesk
subcategory: Netwerkstoringen
description: Diagnosepad voor een client die geen DHCP-adres krijgt en zichzelf een APIPA-adres in 169.254.0.0/16 geeft.
kind: troubleshooting
platform: Windows 10/11 (client), Windows Server (DHCP-server)
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: gemiddeld
tech: [CMD, PowerShell, DHCP, TCP/IP]
tags: [dhcp, 169.254, apipa, link-local, geen ip-adres, ipconfig release renew, dhcp server, scope vol, ip helper, automatisch privaat ip-adres]
wp: [B1-K1-W1, B1-K2-W2]
related: [geen-internet-diagnosepad, dns-werkt-niet-diagnosepad, wifi-problemen-diagnosepad, logs-verzamelen-interpreteren, oplossing-documenteren-escaleren, dhcp-scope-beheren, dhcp-dora, ip-bereiken-rfc1918-apipa-loopback]
rights: Administrator voor ipconfig /release en /renew en adapterbeheer; DHCP-serverbeheer vereist beheerrechten op de server
status: official
errorcodes: [169.254.0.0/16]
source: RFC 3927 - Dynamic Configuration of IPv4 Link-Local Addresses | https://www.rfc-editor.org/rfc/rfc3927 | official | RFC 3927
source: RFC 2131 - Dynamic Host Configuration Protocol | https://www.rfc-editor.org/rfc/rfc2131 | official | RFC 2131
source: ipconfig | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/ipconfig | official | Windows Server documentatie, niet live gecontroleerd (2026-12)
---
## Doel

Uitzoeken waarom een client geen adres van een DHCP-server krijgt en daardoor een automatisch adres in 169.254.0.0/16 (APIPA, link-local) neemt. Zo'n adres werkt alleen op het eigen segment; verkeer naar andere netwerken en het internet lukt niet.

## Wanneer gebruik je dit?

- `ipconfig` toont een IPv4-adres dat begint met 169.254.
- Een gebruiker meldt "beperkte connectiviteit" of geen verbinding, vooral na het verplaatsen naar een andere kamer, dockingstation of VLAN.
- Meerdere devices op hetzelfde segment hebben tegelijk geen adres: verdenk dan de DHCP-server of het pad ernaartoe.

## Commando's

Eerst alleen lezen:

```cmd safe
ipconfig /all
```

```powershell safe
Get-NetIPAddress -AddressFamily IPv4
Get-NetAdapter
Get-Service -Name Dhcp
```

Een nieuw adres aanvragen (wijzigt de IP-configuratie van de adapter):

```cmd change admin
ipconfig /release
ipconfig /renew
```

Adapter herstarten:

```powershell change admin
Restart-NetAdapter -Name "Ethernet"
```

Op de DHCP-server controleren (read-only, DhcpServer-module):

```powershell safe admin
Get-DhcpServerv4Scope
Get-DhcpServerv4ScopeStatistics
```

## Diagnosepad

1. **Bevestig het probleem**: `ipconfig /all` toont "Autoconfiguration IPv4 Address" in 169.254.x.x of "DHCP Enabled: Yes" zonder geldig adres? Ja -> ga naar stap 2. Nee -> het adres is gewoon geldig: ga terug naar het artikel over geen internet.
2. **Verbinding fysiek in orde**: staat de adapter op `Up` en is de kabel of Wi-Fi verbonden? Ja -> ga naar stap 3. Nee -> herstel de fysieke verbinding en kijk opnieuw.
3. **DHCP-clientservice**: draait de service `Dhcp`? Ja -> ga naar stap 4. Nee -> start de service en probeer stap 4.
4. **Vraag een nieuw adres aan**: voer `ipconfig /release` en `ipconfig /renew` uit als Administrator. Krijg je een geldig adres? Ja -> klaar; ga naar Controle achteraf. Nee -> ga naar stap 5.
5. **Andere clients op hetzelfde segment**: krijgen die wel een adres? Ja -> de DHCP-server is bereikbaar; het probleem is device- of poortspecifiek (switchpoort, VLAN, MAC-filter, port security): escaleer naar netwerkbeheer. Nee -> ga naar stap 6.
6. **DHCP-server en scope**: is de DHCP-service op de server actief en is de scope gevuld? Een volle scope (alle adressen uitgedeeld) of een niet-actieve scope is een klassieke oorzaak. Server in orde? Ja -> ga naar stap 7. Nee -> herstel of vergroot de scope en laat de serverbeheerder beslissen.
7. **Pad naar de DHCP-server**: ligt de server in een ander subnet? Dan moet er een DHCP-relay (op Cisco `ip helper-address`) staan op de gateway. Is dit aanwezig en correct? Ja -> escaleer met een packet capture (UDP 67 en 68). Nee -> escaleer naar netwerkbeheer voor de relay-configuratie.

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `ipconfig /release` | Geeft het DHCP-adres van de adapters terug |
| `ipconfig /renew` | Vraagt een nieuw adres of verlengt het huidige |
| `Get-DhcpServerv4ScopeStatistics` | Toont het aantal vrije en in-gebruik zijnde adressen per scope |
| `Restart-NetAdapter -Name` | Zet de adapter uit en weer aan |

## Voorbeeld

```text output
Ethernet adapter Ethernet:

   Connection-specific DNS Suffix  . :
   Autoconfiguration IPv4 Address. . : 169.254.38.114(Preferred)
   Subnet Mask . . . . . . . . . . . : 255.255.0.0
   Default Gateway . . . . . . . . . :
   DHCP Enabled. . . . . . . . . . . : Yes
```

Dit toont een APIPA-adres zonder gateway. De collega aan de overkant van de gang heeft wel 10.10.20.x; de switchpoort van deze klant zit waarschijnlijk in het verkeerde VLAN.

## Verwachte uitvoer

- Een gezond DHCP-adres staat bij "IPv4 Address", met "DHCP Server" en "Lease Obtained".
- Na een geslaagde `ipconfig /renew` ziet de adapter een adres uit de scope, bijvoorbeeld 10.10.20.57.
- Mislukt `/renew`, dan volgt een foutmelding over het niet kunnen contacteren van de DHCP-server. [!VERIFIEER] de exacte Nederlandse en Engelse bewoording kan per versie verschillen.

## Veelvoorkomende fouten

- Een APIPA-adres is geen foutmelding maar een noodoplossing; het toont dat DHCP faalt.
- `/release` uitvoeren zonder verhoogde rechten geeft een melding dat verhoogde rechten nodig zijn.
- Adres 169.254 na wakker worden op Wi-Fi: de verbinding was nog niet gereed; adapter herstarten lost dit meestal op.
- Een statisch ingesteld adres per ongeluk laten staan: controleer in de adapterinstellingen of "automatisch IP-adres" aanstaat.
- Dubbel adres door een handmatig ingesteld statisch IP binnen de DHCP-range: gebruik reserveringen of sluit het adres uit. [!VERIFIEER] het Windows-gebeurtenis-ID voor adresconflicten voordat je ernaar verwijst.

## Controle achteraf

- `ipconfig /all` toont een adres uit de scope, een standaardgateway en DNS-servers.
- `ping` naar de gateway en naar een intern en extern doel lukt.

## Waarschuwingen

> [!WAARSCHUWING] Pas niets aan in de scope of op de DHCP-server zonder opdracht van de serverbeheerder; wijzigingen raken alle clients.

> [!INFO] 169.254.0.0/16 is gereserveerd voor link-local configuratie (RFC 3927). Zo'n adres wordt nooit door een DHCP-server uitgedeeld.
---
id: aanmelden-domeinverbinding-diagnosepad
title: Aanmelden lukt niet: domeinverbinding diagnosepad
category: servicedesk
subcategory: Aanmelden en domein
description: Diagnosepad voor een domeinclient die niet kan aanmelden of de melding krijgt dat de vertrouwensrelatie met het domein mislukt is: tijd, DNS, Kerberos en secure channel.
kind: troubleshooting
platform: Windows 10/11 in een Active Directory-domein
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: gevorderd
tech: [PowerShell, CMD, Active Directory, Kerberos, DNS]
tags: [aanmelden, inloggen, login, domein, vertrouwensrelatie, trust relationship, secure channel, kerberos, kloktijd, tijd, w32tm, nltest, Test-ComputerSecureChannel, geen logonservers, domein niet bereikbaar, account geblokkeerd, locked out, machine account]
wp: [B1-K1-W1, B1-K1-W2, B1-K2-W2]
related: [dns-werkt-niet-diagnosepad, geen-internet-diagnosepad, toegang-geweigerd-rechten-diagnosepad, vpn-problemen-diagnosepad, logs-verzamelen-interpreteren, oplossing-documenteren-escaleren, ad-gebruikers-groepen-powershell, dns-server-zones-records]
rights: Diagnose als standaardgebruiker mogelijk; Test-ComputerSecureChannel -Repair, w32tm /resync en Reset-ComputerMachinePassword vragen Administrator en domeincredentials
status: official
errorcodes: [1355, 5719, 4625, 4740, 0xC0000133, 0xC000006D, 0xC000006A, 0xC0000234, 0xC0000072]
source: Test-ComputerSecureChannel | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/test-computersecurechannel | official | PowerShell-documentatie, niet live gecontroleerd (2026-12)
source: w32tm | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/w32tm | official | Windows Server documentatie, niet live gecontroleerd (2026-12)
source: nltest | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/nltest | unverified | Windows Server documentatie, niet live gecontroleerd (2026-12)
source: klist | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/klist | official | Windows Server documentatie, niet live gecontroleerd (2026-12)
---
## Doel

Uitzoeken waarom een gebruiker zich niet kan aanmelden op een domeinpc, of waarom een pc zijn domein niet meer vertrouwt. De drie klassieke oorzaken zijn: tijdverschil (Kerberos), onbereikbare of onjuiste DNS, en een kapotte secure channel tussen computeraccount en domein. Daarnaast bestaan er gewone accountoorzaken (verkeerd wachtwoord, geblokkeerd, verlopen).

## Wanneer gebruik je dit?

- Melding: "The trust relationship between this workstation and the primary domain failed."
- Melding: "There are currently no logon servers available to service the logon request."
- Melding: "The specified domain either does not exist or could not be contacted."
- Aanmelden lukt alleen met gecachede gegevens, terwijl de pc op het kantoornetwerk zit.
- Aanmelden lukt op de ene pc wel en op een andere niet met hetzelfde account.

## Commando's

Basiscontrole op de client:

```cmd safe
echo %LOGONSERVER%
echo %USERDNSDOMAIN%
whoami /fqdn
klist
```

Tijd vergelijken met de domeincontroller:

```cmd safe
w32tm /query /status
w32tm /query /source
w32tm /stripchart /computer:dc01.contoso.local /samples:3 /dataonly
```

Domeincontroller en secure channel:

```cmd safe
nltest /dsgetdc:contoso.local
nltest /sc_query:contoso.local
```

```powershell safe
Test-ComputerSecureChannel -Verbose
Resolve-DnsName -Name _ldap._tcp.dc._msdcs.contoso.local -Type SRV
```

Tijd opnieuw synchroniseren (wijzigt de systeemtijd):

```cmd change admin
w32tm /resync
```

Secure channel herstellen (wijzigt het computerwachtwoord in het domein; vereist domeinaccount met rechten):

```powershell change admin
Test-ComputerSecureChannel -Repair -Credential CONTOSO\beheer.adm
```

## Diagnosepad

1. **Is het gebruiker of pc?** Probeer hetzelfde account op een andere domeinpc en een ander account op deze pc. Alleen deze pc faalt? Ja -> ga naar stap 2. Alleen dit account faalt overal? Ja -> ga naar stap 8 (accountproblemen). Beide falen -> ga naar stap 2.
2. **Netwerk**: heeft de pc een geldig IP-adres en bereikt hij de gateway (artikel over geen internet)? Ja -> ga naar stap 3. Nee -> los eerst het netwerk op; zonder verbinding met een domeincontroller mislukt aanmelden.
3. **DNS**: verwijst de pc naar een domein-DNS-server en geeft `Resolve-DnsName -Name _ldap._tcp.dc._msdcs.contoso.local -Type SRV` een domeincontroller terug? Ja -> ga naar stap 4. Nee -> volg het DNS-diagnosepad; een publieke DNS-server als enige resolver is een veelgemaakte fout.
4. **Tijd**: toont `w32tm /stripchart` een verschil van meer dan enkele minuten met de domeincontroller? Kerberos staat standaard maximaal 5 minuten verschil toe. Groter verschil? Ja -> `w32tm /resync` (Administrator) en controleer de tijdzone en de tijdbron; ga daarna terug naar stap 1. Nee -> ga naar stap 5.
5. **Domeincontroller vinden**: geeft `nltest /dsgetdc:contoso.local` een controller terug? Ja -> ga naar stap 6. Nee -> DNS of netwerk naar de controller is gestoord (stap 2 en 3), of er is geen controller beschikbaar: escaleer naar serverbeheer.
6. **Secure channel**: geeft `nltest /sc_query:contoso.local` status 0 (NERR_Success) en `Test-ComputerSecureChannel` de waarde `True`? Ja -> ga naar stap 7. Nee (`False` of fout) -> ga naar stap 9.
7. **Kerberos-tickets**: bekijk met `klist` of er tickets zijn en leeg ze desnoods met `klist purge` voor de aangemelde gebruiker. Lost afmelden en opnieuw aanmelden het op? Ja -> klaar; noteer dat een verouderd ticket de oorzaak was. Nee -> controleer in het Security-logboek de gebeurtenis 4625 met de substatuscode (zie tabel) en ga naar stap 8.
8. **Accountproblemen**: is het account geblokkeerd, uitgeschakeld, verlopen of is het wachtwoord verlopen? Een beheerder kan dit controleren in Active Directory. Ja -> deblokkeer of reset het wachtwoord volgens de procedure van de organisatie en controleer de oorzaak van het blokkeren (bijvoorbeeld een oud wachtwoord op een telefoon). Nee -> escaleer met de gegevens uit het logboek.
9. **Herstel secure channel**: voer `Test-ComputerSecureChannel -Repair -Credential ...` uit met een account dat dit mag. Lukt het en geeft een volgende test `True`? Ja -> start de pc opnieuw op en test aanmelden. Nee -> de computeraccount ontbreekt of is uitgeschakeld in AD of wordt dubbel gebruikt: escaleer naar serverbeheer; opnieuw lid maken van het domein is een laatste redmiddel en niet iets om op eigen houtje te doen.

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `nltest /dsgetdc:domein` | Zoekt een domeincontroller voor het domein |
| `nltest /sc_query:domein` | Toont de status van het secure channel met het domein |
| `w32tm /query /status` | Toont tijdsynchronisatiestatus en bron |
| `w32tm /stripchart /computer: /samples: /dataonly` | Toont het tijdverschil met een andere computer |
| `Test-ComputerSecureChannel -Repair` | Herstelt het secure channel door het computerwachtwoord te resetten |
| `klist purge` | Verwijdert Kerberos-tickets van de huidige aanmeldsessie |

## Voorbeeld

Een laptop meldt na terugkomst van een lange afwezigheid dat de vertrouwensrelatie mislukt is.

```text output
C:\> nltest /sc_query:contoso.local
Flags: 0
Trusted DC Name
Trusted DC Connection Status Status = 1311 0x51f ERROR_NO_LOGON_SERVERS
The command completed with one or more errors
```

De laptop vindt geen domeincontroller. Is het netwerk (VPN) in orde en blijft de foutmelding, dan moet het secure channel hersteld worden met `Test-ComputerSecureChannel -Repair`.

> [!VERIFIEER] De exacte uitvoerregels hangen af van versie en situatie; gebruik dit voorbeeld alleen als indicatie.

## Verwachte uitvoer

Een gezond secure channel levert met `nltest /sc_query` ongeveer het volgende op.

```text output
Flags: 30 HAS_IP  HAS_TIMESERV
Trusted DC Name \\dc01.contoso.local
Trusted DC Connection Status Status = 0 0x0 NERR_Success
The command completed successfully
```

`Test-ComputerSecureChannel` geeft `True` of `False`. Gebeurtenissen die je in de logboeken kunt tegenkomen:

| ID | Logboek | Betekenis |
|---|---|---|
| 4625 | Security | Mislukte aanmelding; de substatus noemt de reden |
| 4740 | Security (domeincontroller) | Een gebruikersaccount is geblokkeerd |
| 5719 | System (bron Netlogon) | Er was geen domeincontroller beschikbaar bij het opstarten |

Substatuscodes bij 4625:

| Code | Betekenis |
|---|---|
| 0xC000006A | Gebruikersnaam goed, wachtwoord onjuist |
| 0xC0000064 | Gebruikersnaam bestaat niet |
| 0xC000006D | Algemene aanmeldfout (slechte gebruikersnaam of authenticatiegegevens) |
| 0xC0000072 | Account is uitgeschakeld |
| 0xC0000234 | Account is geblokkeerd |
| 0xC0000133 | Klokken van client en domeincontroller lopen te ver uit elkaar |

## Veelvoorkomende fouten

- Een pc die lang uit stond of uit een oude back-up is hersteld heeft een verlopen computerwachtwoord: de secure channel is stuk terwijl het netwerk in orde is.
- Een gekloonde pc zonder correcte voorbereiding botst met de bestaande computeraccount.
- Een publieke DNS-server als eerste DNS-server laat de pc de domeincontroller niet vinden.
- Tijdzone en tijd lopen uit elkaar na een lege CMOS-batterij of een verkeerde virtuele-machinetijdsynchronisatie.
- "Gebruiker geblokkeerd": een apparaat met oud wachtwoord (telefoon, ingeplande taak) blijft proberen en blokkeert het account steeds opnieuw.
- Het account is wel goed, maar de pc zit buiten het kantoor zonder VPN: de aanmelding gaat dan via gecachede gegevens en melding over onbereikbaar domein.

## Controle achteraf

- Aanmelden lukt met een domeinaccount op het kantoornetwerk.
- `Test-ComputerSecureChannel` geeft `True`; `nltest /sc_query:contoso.local` geeft status 0.
- Controleer dat de groepsbeleid- en share-toegang weer werkt voor de gebruiker.

## Waarschuwingen

> [!WAARSCHUWING] Reset wachtwoorden of herstel een secure channel alleen met schriftelijke opdracht of volgens de procedure van de organisatie en nadat je de identiteit van de gebruiker hebt gecontroleerd. Dit is ook een route voor misbruik.

> [!WAARSCHUWING] Zet nooit de tijd handmatig honderden minuten om als oplossing zonder te begrijpen waarom het verschil ontstond; herstel de tijdbron.

> [!TIP] Is een ingelogde sessie nog mogelijk met een lokaal beheerdersaccount? Gebruik dat voor de diagnose, zodat je het domeinaccount niet blokkeert.
---
id: printerproblemen-diagnosepad
title: Printer- en driverproblemen: diagnosepad
category: servicedesk
subcategory: Printers en randapparatuur
description: Diagnosepad voor een printer die niet afdrukt, een vastgelopen printopdracht of een driver die niet installeert, met spooler en netwerkcontrole.
kind: troubleshooting
platform: Windows 10/11
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: gemiddeld
tech: [PowerShell, CMD, Print Spooler, Printers]
tags: [printer, printen, afdrukken, spooler, print spooler, printerdriver, driver, vastgelopen printopdracht, printer offline, afdrukwachtrij, Get-Printer, Restart-Service, 0x0000011b, 0x00000709, 0x00000bcb, printserver]
wp: [B1-K1-W1, B1-K1-W2, B1-K1-W3]
related: [service-start-niet-diagnosepad, toegang-geweigerd-rechten-diagnosepad, logs-verzamelen-interpreteren, oplossing-documenteren-escaleren, net-use-systeemfouten-5-53-67-1219-1326]
rights: Geen verhoogde rechten voor lezen; Administrator voor het herstarten van de spooler en het verwijderen van drivers
status: official
errorcodes: [0x0000011b, 0x00000709, 0x00000bcb]
source: Get-Printer | https://learn.microsoft.com/en-us/powershell/module/printmanagement/get-printer | official | PowerShell-documentatie, niet live gecontroleerd (2026-12)
source: Restart-Service | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/restart-service | official | PowerShell-documentatie, niet live gecontroleerd (2026-12)
source: Test-NetConnection | https://learn.microsoft.com/en-us/powershell/module/nettcpip/test-netconnection | official | PowerShell-documentatie, niet live gecontroleerd (2026-12)
---
## Doel

Bepalen of een printprobleem bij de gebruiker, bij de printerwachtrij (spooler), bij de driver, bij de printserver of bij de printer zelf zit, en het zo klein mogelijk oplossen.

## Wanneer gebruik je dit?

- Een printopdracht blijft "Bezig met afdrukken" of "Fout" staan.
- De printer staat "Offline" of is niet zichtbaar.
- Installeren of verbinden met een gedeelde printer geeft een foutcode.
- Alle gebruikers op een printserver kunnen niet afdrukken (dan is het geen enkelvoudige client-storing).

## Commando's

Eerst alleen lezen:

```powershell safe
Get-Printer | Select-Object Name, DriverName, PortName, PrinterStatus
Get-PrintJob -PrinterName "Kantoor-Printer-1"
Get-PrinterPort | Select-Object Name, PrinterHostAddress
Get-Service -Name Spooler
```

Is de printer op het netwerk bereikbaar (RAW-poort 9100 is gebruikelijk voor veel netwerkprinters)?

```powershell safe
Test-NetConnection -ComputerName 10.10.5.30 -Port 9100
```

Een vastzittende opdracht verwijderen:

```powershell change
Remove-PrintJob -PrinterName "Kantoor-Printer-1" -ID 3
```

Print Spooler herstarten (wist niet de wachtrij, maar onderbreekt wel alle afdrukken op deze pc):

```powershell change admin
Restart-Service -Name Spooler
```

De hele wachtrij leegmaken wanneer opdrachten niet te verwijderen zijn. Dit verwijdert alle wachtende printopdrachten van alle gebruikers op deze pc. Test eerst met alleen het tonen van de inhoud:

```powershell safe admin
Get-ChildItem C:\Windows\System32\spool\PRINTERS
```

```powershell danger admin
Stop-Service -Name Spooler
Remove-Item -Path C:\Windows\System32\spool\PRINTERS\* -Force
Start-Service -Name Spooler
```

Printer en driver opnieuw verbinden:

```powershell change admin
Remove-Printer -Name "Kantoor-Printer-1"
Add-Printer -ConnectionName \\printsrv01\Kantoor-Printer-1
```

## Diagnosepad

1. **Reikwijdte**: kunnen andere gebruikers wel afdrukken naar dezelfde printer? Ja -> het probleem is client-specifiek: ga naar stap 2. Nee -> kijk of de printer aanstaat, papier/toner/storing, en of de printserver draait; bij een printserver of printerstoring ga naar stap 7.
2. **Spooler-service**: draait `Spooler`? Ja -> ga naar stap 3. Nee -> start de service (Administrator); start hij niet, volg het artikel over service start niet.
3. **Wachtrij**: staat er een vastzittende opdracht in de wachtrij (`Get-PrintJob`)? Ja -> verwijder de opdracht; gaat dat niet, herstart de spooler; blijft het hangen, maak de spoolmap leeg (stap 6). Nee -> ga naar stap 4.
4. **Printer en poort**: is de printer "Offline" en klopt de poort (IP-adres) nog? Een gewijzigd IP-adres door DHCP is een klassieke oorzaak. `Test-NetConnection -Port 9100` geeft `TcpTestSucceeded : True`? Ja -> ga naar stap 5. Nee -> printer aan het netwerk, IP-adres of poort opnieuw instellen; blijft het mislukken, kijk naar het netwerkartikel.
5. **Driver**: verscheen het probleem na een driverupdate of na een grote Windows-update, of mislukt het installeren van de driver? Ja -> verwijder de printer en driver en installeer de goedgekeurde driver opnieuw. Nee -> ga naar stap 6.
6. **Spoolmap**: herstart de spooler en maak zo nodig de map `C:\Windows\System32\spool\PRINTERS` leeg (zie waarschuwing). Lost het dit op? Ja -> klaar. Nee -> ga naar stap 7.
7. **Printserver en printer**: controleer op de printserver of de wachtrij gepauzeerd is, de service draait en er genoeg schijfruimte is. Is er een apparaatfout (display printer)? Ja -> beheer van de printer of leverancier. Nee -> escaleer met de gegevens uit het logboek.

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `Get-Printer` | Toont de geïnstalleerde printers met driver en poort |
| `Get-PrintJob -PrinterName` | Toont opdrachten in de wachtrij |
| `Remove-PrintJob -ID` | Verwijdert één opdracht |
| `Test-NetConnection -Port 9100` | Controleert de bereikbaarheid van de printerpoort |
| `Add-Printer -ConnectionName` | Verbindt met een gedeelde printer op een printserver |

## Voorbeeld

```text output
Name                PrinterStatus  DriverName                 PortName
----                -------------  ----------                 --------
Kantoor-Printer-1   Offline        HP Universal Printing PCL 6 IP_10.10.5.30
```

De printer staat offline en de poort is `IP_10.10.5.30`. De ping lukt, maar `Test-NetConnection -Port 9100` mislukt: de printer is verhuisd naar een nieuw IP-adres. Pas de poort aan of reserveer een vast adres.

## Verwachte uitvoer

Na het herstarten van de spooler zou `Get-Service -Name Spooler` de status `Running` moeten tonen en printopdrachten opnieuw verwerkt worden. Alleen de wachtrij op deze pc wordt beïnvloed.

## Veelvoorkomende fouten

- **0x0000011b**, **0x00000709** en **0x00000bcb** komen voor bij het verbinden met een gedeelde printer na beveiligingsupdates; de oorzaken hangen samen met Windows-beveiligingswijzigingen voor printen. [!VERIFIEER] controleer in de Microsoft-documentatie bij de betreffende update wat de actuele oplossing is voordat je beleid of registerwaarden wijzigt.
- Standaardprinter springt steeds terug: Windows kan de laatst gebruikte printer als standaard instellen; dit is een gebruiksinstelling.
- Printer wordt bij elke aanmelding opnieuw geïnstalleerd: een GPO of aanmeldscript installeert de printer opnieuw.
- Opdrachten staan in de wachtrij maar printen niet: de printer is offline, de poort is onjuist of de driver is niet compatibel.

## Controle achteraf

- Druk een testpagina af en laat de gebruiker de oorspronkelijke opdracht herhalen.
- Controleer dat de wachtrij leeg raakt en dat de printer `Normal` meldt.

## Waarschuwingen

> [!WAARSCHUWING] Het leegmaken van de spoolmap verwijdert alle wachtende printopdrachten van alle gebruikers op deze pc, zonder terugdraaien. Waarschuw gebruikers en test eerst met `Get-ChildItem`.

> [!INFO] Het logboek Microsoft-Windows-PrintService/Operational is mogelijk standaard uitgeschakeld. [!VERIFIEER] controleer dit in Logboeken voordat je ervan uitgaat dat er gebeurtenissen zijn.
---
id: service-start-niet-diagnosepad
title: Windows-service start niet: diagnosepad
category: servicedesk
subcategory: Services en processen
description: Diagnosepad wanneer een Windows-service niet start of direct stopt, met Service Control Manager-gebeurtenissen, afhankelijkheden en aanmeldaccount.
kind: troubleshooting
platform: Windows 10/11, Windows Server
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: gemiddeld
tech: [PowerShell, CMD, Services, Event Viewer]
tags: [service start niet, service, services.msc, Get-Service, Start-Service, sc query, afhankelijkheid, dependency, service logon, event 7000, event 7031, error 1053, error 1068, error 1069, Service Control Manager, timeout service]
wp: [B1-K1-W1, B1-K2-W2, B1-K3-W2]
related: [logs-verzamelen-interpreteren, printerproblemen-diagnosepad, toegang-geweigerd-rechten-diagnosepad, aanmelden-domeinverbinding-diagnosepad, oplossing-documenteren-escaleren, windows-foutcodes-hresult-win32, services-processen-beheren, event-viewer-get-winevent-wevtutil, powershell-service-controle]
rights: Lezen als standaardgebruiker; starten, stoppen en configureren vereist Administrator
status: official
errorcodes: [7000, 7001, 7009, 7011, 7023, 7024, 7031, 7034, 7045, 1053, 1058, 1060, 1067, 1068, 1069]
source: Get-Service | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/get-service | official | PowerShell-documentatie, niet live gecontroleerd (2026-12)
source: Start-Service | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/start-service | official | PowerShell-documentatie, niet live gecontroleerd (2026-12)
source: Get-WinEvent | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.diagnostics/get-winevent | official | PowerShell-documentatie, niet live gecontroleerd (2026-12)
---
## Doel

Uitzoeken waarom een service niet start of meteen weer stopt. De oorzaak zit bijna altijd in één van deze vier: een afhankelijkheid (andere service) faalt, het aanmeldaccount van de service is niet meer geldig, het uitvoerbare bestand of een configuratie ontbreekt of is beschadigd, of de service heeft te weinig tijd of rechten.

## Wanneer gebruik je dit?

- `Start-Service` of de knop Starten in `services.msc` geeft een foutmelding.
- Een service die automatisch zou moeten starten staat na het opstarten op Gestopt.
- Een applicatie meldt dat een achtergrondservice niet bereikbaar is.

## Commando's

Eerst alleen lezen:

```powershell safe
Get-Service -Name Spooler | Format-List Name, DisplayName, Status, StartType
Get-Service -Name Spooler -RequiredServices
Get-Service -Name Spooler -DependentServices
Get-CimInstance Win32_Service -Filter "Name='Spooler'" | Select-Object Name, StartName, StartMode, State, ExitCode, PathName
```

```cmd safe
sc.exe query Spooler
sc.exe qc Spooler
```

Relevante gebeurtenissen uit het System-logboek (laatste 24 uur):

```powershell safe
Get-WinEvent -FilterHashtable @{ LogName='System'; ProviderName='Service Control Manager'; StartTime=(Get-Date).AddHours(-24) } | Where-Object { $_.Id -in 7000,7001,7009,7011,7023,7024,7031,7034 } | Select-Object TimeCreated, Id, Message
```

Een service starten (wijzigt de toestand van het systeem):

```powershell change admin
Start-Service -Name Spooler
```

## Diagnosepad

1. **Wat meldt Windows?** Noteer de exacte foutmelding en de nummers (bijvoorbeeld fout 1068 of 1069) en kijk in het System-logboek naar de bijbehorende gebeurtenis (zie tabel). Is er een duidelijke melding? Ja -> volg de verwijzing in de tabel. Nee -> ga naar stap 2.
2. **Is de service uitgeschakeld?** `StartType` is `Disabled`? Ja -> foutcode 1058: zet de starttype op Handmatig of Automatisch en probeer opnieuw (alleen als dat de bedoeling is). Nee -> ga naar stap 3.
3. **Afhankelijkheden**: staan alle `RequiredServices` op `Running`? Ja -> ga naar stap 4. Nee -> fout 1068; start eerst de onderliggende service en los daarvan de oorzaak op (herhaal dit diagnosepad).
4. **Aanmeldaccount**: onder `StartName` staat een domein- of lokaal account en het wachtwoord is veranderd of het account is geblokkeerd? Fout 1069 en gebeurtenis 7000 passen hierbij. Ja -> werk de service-aanmelding bij volgens procedure. Nee -> ga naar stap 5.
5. **Bestand en configuratie**: bestaat het bestand onder `PathName` nog? Is het door antivirus verwijderd of na een update veranderd? Fout 1060 betekent dat de service niet (meer) bestaat. Ja -> herstel of herinstalleer de toepassing. Nee -> ga naar stap 6.
6. **Time-out of crash**: start de service maar stopt hij direct (7031, 7034) of geeft 1053/7009 een time-out? Ja -> kijk in het logboek van de toepassing zelf en in `Application` voor de fout; er is een toepassingsprobleem en de leverancier of beheerder moet verder. Nee -> ga naar stap 7.
7. **Systeemintegriteit en herstart**: een herstart en `sfc /scannow` (Administrator) kunnen beschadigde systeembestanden herstellen. Helpt dit? Ja -> klaar. Nee -> escaleer met foutcode, gebeurtenis-ID en tijdstip.

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `Get-Service -RequiredServices` | Services waarvan deze service afhangt |
| `Get-Service -DependentServices` | Services die van deze service afhangen |
| `StartName` | Account waaronder de service draait |
| `StartMode` / `StartType` | Automatisch, Handmatig of Disabled |
| `sc.exe qc` | Toont de configuratie van een service |

## Voorbeeld

Een boekhoudservice start niet; `Start-Service -Name AcmeSync` geeft een foutmelding en er staat een gebeurtenis in het logboek.

```text output
Start-Service : Service 'AcmeSync (AcmeSync)' cannot be started due to the following error: Cannot start service AcmeSync on computer '.'.
```

Daarna blijkt uit `Get-CimInstance Win32_Service` dat `StartName` een serviceaccount is waarvan het wachtwoord onlangs is gewijzigd. Dat past bij fout 1069. De beheerder werkt het wachtwoord bij op het tabblad Aanmelden in `services.msc`.

## Verwachte uitvoer

Gebeurtenissen van Service Control Manager die in het System-logboek voorkomen:

| ID | Betekenis (kort) |
|---|---|
| 7000 | Een service kon niet starten; de melding bevat de reden |
| 7001 | Een service is afhankelijk van een service die niet gestart is |
| 7009 | Time-out (standaard 30 seconden) tijdens wachten op de verbinding met de service |
| 7011 | Time-out tijdens het wachten op een antwoord van de service |
| 7023 | De service is beëindigd met een fout |
| 7024 | De service is beëindigd met een servicespecifieke fout |
| 7031 | De service is onverwacht beëindigd; er wordt een herstelactie uitgevoerd |
| 7034 | De service is onverwacht beëindigd |
| 7045 | Er is een nieuwe service geïnstalleerd |

Windows-foutcodes die bij het handmatig starten kunnen verschijnen:

| Fout | Betekenis |
|---|---|
| 1053 | De service reageerde niet tijdig op het start- of beheerverzoek |
| 1058 | De service is uitgeschakeld of heeft geen ingeschakelde apparaten |
| 1060 | De opgegeven service bestaat niet als geïnstalleerde service |
| 1067 | Het proces is onverwacht beëindigd |
| 1068 | De afhankelijkheidsservice of -groep kon niet starten |
| 1069 | De service kon niet starten door een aanmeldfout |

> [!VERIFIEER] Gebeurtenis 7038 (service kan niet aanmelden) en de registerwaarde ServicesPipeTimeout voor de time-out zijn niet in dit artikel opgenomen omdat de exacte details gecontroleerd moeten worden voordat ze als oplossing worden gebruikt.

## Veelvoorkomende fouten

- Een service wordt herhaaldelijk herstart door herstelacties; het eigenlijke probleem staat eerder in het logboek dan de 7031.
- Alleen de foutcode in het ticket zetten en niet de gebeurtenis-ID: zonder gebeurtenis-ID en tijd kan een beheerder weinig.
- Service handmatig op Automatisch zetten zonder de oorzaak te kennen: dit verbergt de fout tot de volgende herstart.
- Een service die als normale gebruiker niet gestart kan worden: dit is bedoeld gedrag, geen fout.

## Controle achteraf

- `Get-Service` toont `Running`; de gebeurtenissen 7036 (running) verschijnen.
- De toepassing die de service gebruikt werkt, en de service blijft na een herstart draaien.

## Waarschuwingen

> [!WAARSCHUWING] Stop of herstart services op productieservers (database, domein, DNS, DHCP) alleen in overleg met de beheerder; dit raakt alle gebruikers.

> [!TIP] Meer dan één afhankelijkheid mislukt? Zoek de laagste service in de keten; die staat meestal als eerste in het logboek.
---
id: trage-pc-diagnosepad
title: Trage pc: CPU, geheugen en schijf diagnosepad
category: servicedesk
subcategory: Prestaties
description: Diagnosepad voor een trage Windows-pc waarbij je CPU, geheugen, schijf en opstartprogramma's meet voordat je iets wijzigt.
kind: troubleshooting
platform: Windows 10/11
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: gemiddeld
tech: [PowerShell, CMD, Performance, Task Manager]
tags: [trage pc, traag, langzaam, vastlopen, laggy, hoge cpu, weinig geheugen, schijf 100 procent, opstarten traag, prestaties, performance, Get-Counter, Get-Process, taakbeheer, slow computer, opstartprogramma]
wp: [B1-K1-W1, B1-K1-W2, B1-K1-W3, B1-K2-W2]
related: [logs-verzamelen-interpreteren, service-start-niet-diagnosepad, blauw-scherm-stopcodes, oplossing-documenteren-escaleren, server-prestaties-get-counter-perfmon, services-processen-beheren]
rights: Meten als standaardgebruiker; sfc en DISM vragen Administrator
status: official
errorcodes: []
source: Get-Counter | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.diagnostics/get-counter | official | PowerShell-documentatie, niet live gecontroleerd (2026-12)
source: Get-Process | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/get-process | official | PowerShell-documentatie, niet live gecontroleerd (2026-12)
source: Get-PhysicalDisk | https://learn.microsoft.com/en-us/powershell/module/storage/get-physicaldisk | official | PowerShell-documentatie, niet live gecontroleerd (2026-12)
---
## Doel

Eerst meten, dan pas oplossen. Bepaal welke grondstof schaars is: processor, werkgeheugen of schijf. Dat voorkomt dat je willekeurig software verwijdert of een pc herinstalleert.

## Wanneer gebruik je dit?

- Een gebruiker meldt dat de pc "traag" of "bevroren" is.
- Opstarten of aanmelden duurt veel langer dan voorheen.
- Programma's reageren niet meer, de ventilator draait hard.

## Commando's

Wat gebruikt processor en geheugen nu?

```powershell safe
Get-Process | Sort-Object CPU -Descending | Select-Object -First 10 Name, Id, CPU, WorkingSet64
Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 10 Name, Id, WorkingSet64
```

Totaal geheugen en vrije ruimte:

```powershell safe
Get-CimInstance Win32_OperatingSystem | Select-Object TotalVisibleMemorySize, FreePhysicalMemory, LastBootUpTime
Get-Volume -DriveLetter C | Select-Object DriveLetter, Size, SizeRemaining
Get-PhysicalDisk | Select-Object FriendlyName, MediaType, HealthStatus, OperationalStatus
```

Prestatiemeters via `Get-Counter` (let op: tellernamen zijn taalafhankelijk):

```powershell safe
Get-Counter -Counter '\Processor(_Total)\% Processor Time' -SampleInterval 2 -MaxSamples 5
Get-Counter -Counter '\Memory\Available MBytes'
Get-Counter -Counter '\PhysicalDisk(_Total)\Avg. Disk Queue Length' -SampleInterval 2 -MaxSamples 5
```

Taalonafhankelijk alternatief via WMI-klassen:

```powershell safe
Get-CimInstance Win32_PerfFormattedData_PerfOS_Processor -Filter "Name='_Total'" | Select-Object PercentProcessorTime
Get-CimInstance Win32_PerfFormattedData_PerfDisk_PhysicalDisk -Filter "Name='_Total'" | Select-Object PercentDiskTime, AvgDiskQueueLength
```

Opstartprogramma's bekijken:

```powershell safe
Get-CimInstance Win32_StartupCommand | Select-Object Name, Command, Location
```

Beschadigde systeembestanden controleren en herstellen (kan lang duren):

```cmd change admin
sfc /scannow
DISM /Online /Cleanup-Image /RestoreHealth
```

## Diagnosepad

1. **Wanneer is het traag?** Altijd, alleen bij opstarten, of alleen met één programma? Alleen één programma -> kijk bij dat programma (stap 7). Altijd of bij opstarten -> ga naar stap 2.
2. **Wanneer is er voor het laatst herstart?** Controleer `LastBootUpTime`. Langer dan enkele weken geleden? Ja -> vraag de gebruiker te herstarten (niet snel afsluiten/sluimerstand); is het daarna beter? Ja -> noteer en klaar. Nee -> ga naar stap 3.
3. **Processor**: is `% Processor Time` langdurig hoog (vuistregel: aanhoudend boven circa 80 procent) of staat er een proces bovenaan de CPU-lijst? Ja -> bekijk welk proces het is (Windows Update, virusscanner, zoekindexering, een vastgelopen programma). Nee -> ga naar stap 4.
4. **Geheugen**: is `Available MBytes` laag ten opzichte van het totaal (vuistregel: onder circa 10 procent vrij) en staat er een proces met veel `WorkingSet64`? Ja -> sluit het proces of controleer op een geheugenlek; blijft het structureel tekort, dan is meer RAM nodig. Nee -> ga naar stap 5.
5. **Schijf**: is `PercentDiskTime` aanhoudend rond 100 en is `AvgDiskQueueLength` hoog? Ja -> bekijk `Get-PhysicalDisk` (HealthStatus) en `Get-Volume` (bijna vol?); een mechanische schijf of een defecte schijf geeft dit beeld. Nee -> ga naar stap 6.
6. **Opstart en systeem**: staan er veel opstartprogramma's, of zijn er beschadigde systeembestanden? Ja -> beperk opstartprogramma's volgens beleid; voer `sfc /scannow` uit. Nee -> ga naar stap 7.
7. **Software en malware**: wordt de pc geraakt door een specifiek programma, een verouderde driver of malware? Controleer op onbekende processen en voer een scan uit volgens beleid; escaleer naar securitybeheer bij verdachte activiteit.

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `-SampleInterval` | Aantal seconden tussen twee metingen |
| `-MaxSamples` | Aantal metingen dat je verzamelt |
| `WorkingSet64` | Werkgeheugen van een proces in bytes |
| `FreePhysicalMemory` | Vrij werkgeheugen in kilobytes |
| `PercentDiskTime` | Percentage tijd dat de schijf bezig is |

## Voorbeeld

```text output
Name        Id       CPU WorkingSet64
----        --       --- ------------
MsMpEng   4120  812,4531    318537728
chrome    9012  203,1875   1021837312
Teams     7700   90,5625    508907520
```

`MsMpEng` (de Windows Defender-engine) staat bovenaan de CPU-lijst, terwijl de pc vlak na een grote update is gestart. Is dit na een uur nog zo, dan is er een scan of probleem dat apart onderzocht moet worden.

## Verwachte uitvoer

`Get-Counter` geeft een tijdreeks terug met een tijdstempel en een waarde per teller. Een korte piek is normaal; relevant is wat aanhoudt over meerdere metingen.

## Veelvoorkomende fouten

- **Tellernamen**: op een Nederlandse Windows kunnen de namen van prestatietellers vertaald zijn, waardoor `Get-Counter '\Processor(_Total)\% Processor Time'` niet werkt. [!VERIFIEER] zoek de lokale naam met `Get-Counter -ListSet Processor` of gebruik de WMI-klassen hierboven.
- Alleen kijken naar Taakbeheer-momentopname: één piek zegt niets, meet meerdere samples.
- Direct een schijfreiniger of herinstallatie voorstellen zonder te meten.
- Een SSD-gerelateerde melding zoals een slechte `HealthStatus` negeren: dit is een voorbode van dataverlies, zie ook Waarschuwingen.

## Controle achteraf

- Meet dezelfde tellers opnieuw en vergelijk met de eerste meting.
- Vraag de gebruiker de oorspronkelijke taak te herhalen en noteer de verbetering.

## Waarschuwingen

> [!WAARSCHUWING] Is `HealthStatus` van een schijf niet `Healthy`, maak dan direct een back-up van de gegevens van de gebruiker voordat je iets anders doet.

> [!TIP] Beschrijf in het ticket welke grondstof schaars bleek (CPU, geheugen of schijf) en welke meting dat aantoonde. Dat helpt bij structurele oorzaken, zoals te weinig RAM op een hele serie pc's.
---
id: toegang-geweigerd-rechten-diagnosepad
title: Toegang geweigerd: rechten en shares diagnosepad
category: servicedesk
subcategory: Rechten en toegang
description: Diagnosepad voor "Access is denied" of 0x80070005 bij mappen, bestanden en netwerkshares, met het onderscheid tussen share-rechten en NTFS-rechten.
kind: troubleshooting
platform: Windows 10/11, Windows Server (bestandsserver)
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: gemiddeld
tech: [PowerShell, CMD, NTFS, SMB, icacls]
tags: [toegang geweigerd, access denied, 0x80070005, rechten, machtigingen, permissions, share, netwerkmap, ntfs, icacls, whoami, geen toegang, bestand niet te openen, groepslidmaatschap, you do not have permission]
wp: [B1-K1-W1, B1-K1-W2, B1-K2-W2]
related: [net-use-systeemfouten-5-53-67-1219-1326, windows-foutcodes-hresult-win32, aanmelden-domeinverbinding-diagnosepad, printerproblemen-diagnosepad, logs-verzamelen-interpreteren, oplossing-documenteren-escaleren, ntfs-rechten-icacls, fileserver-agdlp-smbshare]
rights: Lezen van rechten zonder verhoogde rechten bij eigen mappen; Administrator of een gedelegeerde beheerder voor het wijzigen van rechten
status: official
errorcodes: [0x80070005, 5]
source: icacls | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/icacls | official | Windows Server documentatie, niet live gecontroleerd (2026-12)
source: whoami | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/whoami | official | Windows Server documentatie, niet live gecontroleerd (2026-12)
source: Get-SmbShareAccess | https://learn.microsoft.com/en-us/powershell/module/smbshare/get-smbshareaccess | official | PowerShell-documentatie, niet live gecontroleerd (2026-12)
---
## Doel

Vaststellen waarom een gebruiker een map, bestand of share niet mag benaderen, en bepalen of de oorzaak ligt bij share-rechten, NTFS-rechten, groepslidmaatschap, een geweigerde regel of iets anders (een open bestand, een beveiligingsfunctie).

## Wanneer gebruik je dit?

- Melding "Access is denied" of "Toegang geweigerd" bij het openen, opslaan of verwijderen.
- Melding "You do not have permission to access \\fs01\Team. Contact your network administrator to request access."
- Foutcode `0x80070005` in een Windows-dialoog.
- Een gebruiker kan een map wel openen maar er niets in opslaan.

## Commando's

Wie is de gebruiker en welke groepen heeft het toegangstoken?

```cmd safe
whoami /user
whoami /groups
whoami /priv
```

NTFS-rechten van een map lezen:

```cmd safe
icacls D:\Data\Team
```

```powershell safe
Get-Acl D:\Data\Team | Format-List Owner, AccessToString
```

Share-rechten bekijken (op de bestandsserver):

```powershell safe admin
Get-SmbShare -Name Team
Get-SmbShareAccess -Name Team
```

Op de client: welke verbindingen zijn er?

```cmd safe
net use
```

Recht toekennen aan een groep (wijzigt NTFS-rechten; Administrator of gedelegeerd beheer nodig):

```cmd change admin
icacls D:\Data\Team /grant "CONTOSO\g-team-wijzigen:(OI)(CI)M"
```

## Diagnosepad

1. **Reproduceer en noteer**: welke gebruiker, welk pad (UNC-pad of lokaal), welke handeling (lezen, schrijven, verwijderen) en de exacte melding. Is het pad een netwerkshare? Ja -> ga naar stap 2. Nee (lokaal pad) -> ga naar stap 5.
2. **Netwerkpad bereikbaar?** Lukt `ping` of `Test-NetConnection -Port 445` naar de server en is de share-naam juist? Ja -> ga naar stap 3. Nee -> dit is geen rechtenprobleem; zie het artikel over net use-systeemfouten (53 of 67).
3. **Share-rechten**: staat de gebruiker (of een groep waar die in zit) in `Get-SmbShareAccess` met voldoende recht (Read of Change)? Ja -> ga naar stap 4. Nee -> pas de share-rechten aan via de beheerder.
4. **NTFS-rechten**: tonen `icacls` en `Get-Acl` dat de gebruiker of een groep van de gebruiker recht heeft (R, RX, M, F)? Is er een expliciete weigeren-regel (`(DENY)`)? Ja -> weigeren wint van toestaan; verwijder de weigeren-regel of de gebruiker uit die groep (met toestemming). Nee, maar geen toekenning -> ga naar stap 6.
5. **Lokale map of bestand**: is het een systeemmap (bijvoorbeeld `C:\Windows`, `C:\Program Files`) of een bestand van een andere gebruiker? Dan is "geweigerd" normaal gedrag voor een standaardgebruiker. Moet het toch? Ja -> gebruik een uitvoering met verhoogde rechten via de goedgekeurde procedure. Nee -> ga naar stap 6.
6. **Groepslidmaatschap actueel?** Toont `whoami /groups` de groep die recent is toegevoegd? Nee -> de gebruiker moet afmelden en opnieuw aanmelden (het toegangstoken wordt bij aanmelden gebouwd); ga terug naar stap 4. Ja -> ga naar stap 7.
7. **Overige oorzaken**: staat het bestand open bij iemand anders of in een ander programma (dat geeft een ander foutbeeld, geen rechtenfout)? Is het bestand alleen-lezen? Blokkeert beveiligingssoftware (bijvoorbeeld "Controlled folder access" van Windows Security) het schrijven? Past een van deze: los het op bij de oorzaak. Niets? -> escaleer met `whoami /groups`, `icacls`-uitvoer, het pad en tijdstip.

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `F` | Volledig beheer |
| `M` | Wijzigen |
| `RX` | Lezen en uitvoeren |
| `R` | Alleen lezen |
| `(OI)(CI)` | Rechten overnemen voor bestanden (OI) en submappen (CI) |
| `(I)` | Recht is geërfd van een bovenliggende map |
| `(DENY)` | Expliciet weigeren; wint van toestaan |

## Voorbeeld

```text output
C:\> icacls D:\Data\Team
D:\Data\Team CONTOSO\g-team-lezen:(OI)(CI)(RX)
             CONTOSO\g-team-wijzigen:(OI)(CI)(M)
             BUILTIN\Administrators:(OI)(CI)(F)
             NT AUTHORITY\SYSTEM:(OI)(CI)(F)
```

Een gebruiker die alleen in `g-team-lezen` zit, kan de map lezen maar niet schrijven. De melding "Access is denied" bij opslaan klopt dus: voeg de gebruiker met toestemming toe aan `g-team-wijzigen`.

## Verwachte uitvoer

- `whoami /groups` toont de groepen waarvan de gebruiker lid is, inclusief SID-gegevens.
- `icacls` toont per regel een account en tussen haakjes de rechten en overerving.
- Bij een share- en NTFS-combinatie geldt: het effectieve recht is het meest beperkende van de share-rechten en de NTFS-rechten.

## Veelvoorkomende fouten

- Alleen NTFS of alleen share controleren; beide moeten kloppen.
- Rechten aan een persoon toekennen in plaats van aan een groep: dat wordt onbeheersbaar. Gebruik beleid (rechten aan groepen, personen in groepen).
- Groep toegevoegd, maar de gebruiker is niet opnieuw aangemeld.
- Een expliciete weigeren-regel over het hoofd zien.
- `0x80070005` ook bij installaties en updates: daar gaat het om een proces zonder voldoende rechten op een map of registersleutel; zie het artikel over Windows-foutcodes.
- Een "toegang geweigerd" die eigenlijk een bestand-in-gebruik is of een alleen-lezen kenmerk.

## Controle achteraf

- De gebruiker kan het bestand openen, opslaan en verwijderen zoals bedoeld.
- `icacls` toont het toegekende recht en er is geen onbedoeld extra recht gegeven.
- Leg in het ticket vast wie welk recht heeft gegeven en op wiens verzoek.

## Waarschuwingen

> [!WAARSCHUWING] Geef nooit rechten aan "Everyone" of "Domain Users" als oplossing om snel verder te kunnen. Dit is een beveiligingsrisico en vaak niet te herstellen zonder te weten wie het had.

> [!WAARSCHUWING] Wijzig rechten alleen met de toestemming van de eigenaar van de gegevens. Vermeld de toestemming in het ticket.

> [!INFO] Wil je `icacls` testen? Gebruik eerst alleen `icacls pad` zonder wijzigingsvlaggen; dat toont rechten en wijzigt niets.
---
id: vpn-problemen-diagnosepad
title: VPN-problemen: diagnosepad
category: servicedesk
subcategory: Verbinding op afstand
description: Diagnosepad voor een VPN-verbinding die niet tot stand komt, of die wel verbindt maar waarbij interne namen en shares niet werken.
kind: troubleshooting
platform: Windows 10/11 (ingebouwde VPN-client)
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen; externe VPN-clients werken anders
difficulty: gemiddeld
tech: [PowerShell, CMD, VPN, TCP/IP, DNS]
tags: [vpn, vpn werkt niet, thuiswerken, extern verbinden, remote access, fout 691, fout 800, fout 809, rasdial, Get-VpnConnection, ikev2, sstp, l2tp, split tunneling, vpn verbonden maar geen toegang]
wp: [B1-K1-W1, B1-K1-W2, B1-K2-W2]
related: [geen-internet-diagnosepad, dns-werkt-niet-diagnosepad, aanmelden-domeinverbinding-diagnosepad, wifi-problemen-diagnosepad, logs-verzamelen-interpreteren, oplossing-documenteren-escaleren, vpn-typen]
rights: Geen verhoogde rechten voor diagnose; VPN-profielen voor alle gebruikers en routes vragen Administrator
status: practice
errorcodes: [691, 800, 809]
source: Get-VpnConnection | https://learn.microsoft.com/en-us/powershell/module/vpnclient/get-vpnconnection | official | PowerShell-documentatie, niet live gecontroleerd (2026-12)
source: rasdial | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/rasdial | official | Windows Server documentatie, niet live gecontroleerd (2026-12)
source: Test-NetConnection | https://learn.microsoft.com/en-us/powershell/module/nettcpip/test-netconnection | official | PowerShell-documentatie, niet live gecontroleerd (2026-12)
---
## Doel

Onderscheiden tussen een VPN die niet verbindt (internet, naam, poort, authenticatie) en een VPN die verbindt maar waarbij het werken niet lukt (DNS, routes, split tunneling).

## Wanneer gebruik je dit?

- Een thuiswerker kan niet verbinden met het bedrijfsnetwerk.
- De VPN toont "Verbonden", maar interne sites, shares of printers werken niet.
- Foutcode 691, 800 of 809 bij het verbinden.

## Commando's

Profielen en status bekijken:

```powershell safe
Get-VpnConnection | Select-Object Name, ServerAddress, TunnelType, AuthenticationMethod, SplitTunneling, ConnectionStatus
```

Is de VPN-server bereikbaar? (SSTP gebruikt TCP 443; Test-NetConnection test geen UDP, dus niet voor IKEv2.)

```powershell safe
Test-NetConnection -ComputerName vpn.contoso.com -Port 443
Resolve-DnsName vpn.contoso.com
```

Na het verbinden: route en DNS controleren.

```cmd safe
ipconfig /all
route print
nslookup intranet.contoso.local
```

Verbinden en verbreken via de opdrachtregel:

```cmd change
rasdial "Contoso VPN"
rasdial "Contoso VPN" /disconnect
```

## Diagnosepad

1. **Heeft de pc internet?** Open een publieke site. Lukt dat? Ja -> ga naar stap 2. Nee -> volg het artikel over geen internet (denk ook aan hotel- of gasten-Wi-Fi met een inlogpagina).
2. **Kan de VPN-servernaam worden opgelost?** `Resolve-DnsName vpn.contoso.com` geeft een IP-adres? Ja -> ga naar stap 3. Nee -> DNS-probleem; zie het DNS-diagnosepad.
3. **Is de serverpoort bereikbaar?** Voor SSTP: `Test-NetConnection -Port 443`. Lukt het? Ja -> ga naar stap 4. Nee -> een firewall of netwerk (bedrijf, hotel) blokkeert de verbinding; probeer een ander netwerk, bijvoorbeeld de hotspot van een telefoon. Voor IKEv2 en L2TP worden gewoonlijk UDP 500 en 4500 gebruikt, voor PPTP TCP 1723 en GRE; kijk dan naar de documentatie van de serverbeheerder.
4. **Foutcode bij verbinden?** Zie de tabel. 691: de aanmelding is afgewezen, dus controleer gebruikersnaam, wachtwoord, MFA en of het account actief is: ga naar het artikel over aanmelden. 800 of 809: server onbereikbaar of niet-reagerend: ga terug naar stap 3. Geen fout maar vastlopen: ga naar stap 5.
5. **Tijd en certificaten**: staat de tijd en tijdzone goed, en is het servercertificaat of clientcertificaat nog geldig? Nee -> corrigeer tijd of vernieuw het certificaat via de beheerder. Ja -> ga naar stap 6.
6. **Verbonden maar interne namen werken niet?** `ipconfig /all` toont op de VPN-adapter een IP-adres en DNS-server? En geeft `nslookup intranet.contoso.local` een antwoord van de bedrijfs-DNS-server? Ja -> ga naar stap 7. Nee -> VPN geeft geen interne DNS door of de DNS-server is onbereikbaar via de tunnel; escaleer naar netwerkbeheer.
7. **Routes en split tunneling**: staat het interne subnet in `route print` via de VPN-adapter? Nee -> de route wordt niet geduwd (split tunneling of beleid); escaleer naar netwerkbeheer. Ja -> controleer de firewall van de doelserver en de rechten (artikel over toegang geweigerd).

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `Get-VpnConnection` | Toont VPN-profielen van de huidige gebruiker |
| `-AllUserConnection` | Toont profielen voor alle gebruikers (Administrator) |
| `SplitTunneling` | Waar: alleen verkeer voor het interne netwerk gaat door de tunnel |
| `rasdial naam /disconnect` | Verbreekt de verbinding met die naam |

## Voorbeeld

```text output
Name        ServerAddress    TunnelType AuthenticationMethod SplitTunneling ConnectionStatus
----        -------------    ---------- -------------------- -------------- ----------------
Contoso VPN vpn.contoso.com  Ikev2      {Eap}                True           Disconnected
```

Het profiel gebruikt IKEv2. `Test-NetConnection -Port 443` hoeft hier niet te lukken; blokkeert het hotelnetwerk UDP 500 en 4500, dan geeft Windows meestal fout 809. Probeer een telefoonhotspot om dit te bevestigen.

## Verwachte uitvoer

| Fout | Betekenis | Eerste actie |
|---|---|---|
| 691 | Toegang geweigerd; gebruikersnaam of wachtwoord onjuist of account niet toegestaan | Account en MFA controleren |
| 800 | Kan VPN-verbinding niet tot stand brengen; de server is mogelijk niet bereikbaar | Netwerk, naam en poort controleren |
| 809 | De netwerkverbinding tussen de pc en de VPN-server kon niet tot stand worden gebracht omdat de server niet reageert | Firewall en poorten controleren |

> [!VERIFIEER] Foutcodes 789, 812 en 619 zijn niet opgenomen. Controleer de betekenis in de Microsoft-documentatie voordat je ze in een ticket als oorzaak noemt.

## Veelvoorkomende fouten

- Hotel- of openbare Wi-Fi blokkeert VPN-poorten.
- Vergeten dat het wachtwoord recent is gewijzigd en de pc nog het oude opslaat.
- Een verkeerde tijd op de pc laat certificaatcontrole mislukken.
- VPN verbonden terwijl het interne DNS niet wordt gebruikt, waardoor interne namen niet kloppen.
- Wachtwoord op de opdrachtregel typen met `rasdial naam gebruiker wachtwoord`: het wachtwoord komt in beeld en mogelijk in logs. Gebruik dit nooit.

## Controle achteraf

- `ConnectionStatus` toont `Connected` en een intern doel werkt op naam en IP.
- De gebruiker kan zijn gebruikelijke applicaties en shares gebruiken via de VPN.

## Waarschuwingen

> [!WAARSCHUWING] Zet geen beveiliging (bijvoorbeeld certificaatcontrole of MFA) uit om een VPN te laten werken. Escaleer in plaats daarvan.

> [!INFO] Dit artikel beschrijft de ingebouwde Windows VPN-client. Een VPN-product van een leverancier heeft eigen foutcodes en logboeken; raadpleeg die documentatie.
---
id: wifi-problemen-diagnosepad
title: Wi-Fi-problemen: diagnosepad
category: servicedesk
subcategory: Draadloos netwerk
description: Diagnosepad voor Wi-Fi die niet verbindt, vaak wegvalt of traag is, met netsh wlan op Windows en nmcli op Linux.
kind: troubleshooting
platform: Windows 10/11, Linux met NetworkManager
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: gemiddeld
tech: [CMD, PowerShell, Wi-Fi, netsh, nmcli]
tags: [wifi, wi-fi, wlan, draadloos, draadloos netwerk, wifi valt weg, wifi traag, netsh wlan, wlanreport, nmcli, signaalsterkte, wifi wachtwoord, wlan autoconfig, kan niet verbinden met dit netwerk, wireless]
wp: [B1-K1-W1, B1-K1-W2, B1-K2-W2]
related: [geen-internet-diagnosepad, dhcp-probleem-169-254-diagnosepad, vpn-problemen-diagnosepad, logs-verzamelen-interpreteren, oplossing-documenteren-escaleren, wifi-basis]
rights: Lezen zonder verhoogde rechten; netsh wlan show wlanreport en het wijzigen van profielen vragen Administrator
status: practice
errorcodes: []
source: netsh wlan | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/netsh-wlan | unverified | Windows Server documentatie; diepe link niet opnieuw gecontroleerd, controleer de actuele URL
source: Documentatie van nmcli (Debian) | https://manpages.debian.org/ | unverified | Hoofd-URL; zoek de man-pagina nmcli voor de gewenste release
---
## Doel

Vaststellen of een draadloos probleem komt door het signaal, de client (driver, adapter, opgeslagen profiel), de authenticatie (wachtwoord of certificaat) of het netwerk erachter (DHCP, DNS, gateway).

## Wanneer gebruik je dit?

- De pc ziet het netwerk niet of kan er niet mee verbinden.
- Wi-Fi valt regelmatig weg of is alleen op bepaalde plekken traag.
- Verbinden lukt, maar er is geen internet.

## Commando's

Windows, alleen lezen:

```cmd safe
netsh wlan show interfaces
netsh wlan show profiles
netsh wlan show drivers
netsh wlan show networks mode=bssid
```

```powershell safe
Get-NetAdapter | Where-Object { $_.InterfaceDescription -match 'Wireless|Wi-Fi|802.11' }
Get-Service -Name wlansvc
```

Wi-Fi-rapport genereren (Administrator). Het rapport staat daarna als HTML-bestand in `C:\ProgramData\Microsoft\Windows\WlanReport\wlan-report-latest.html`.

```cmd safe admin
netsh wlan show wlanreport
```

Windows, wijzigend:

```cmd change admin
netsh wlan delete profile name="Contoso-Gast"
```

```powershell change admin
Restart-NetAdapter -Name "Wi-Fi"
```

Linux met NetworkManager, alleen lezen:

```bash safe
nmcli device status
nmcli radio wifi
nmcli device wifi list
nmcli connection show
rfkill list
```

Linux, wijzigend:

```bash change
nmcli radio wifi on
nmcli device wifi rescan
nmcli connection up id "Contoso-Corp"
```

## Diagnosepad

1. **Staat Wi-Fi aan?** Is de adapter ingeschakeld, vliegtuigmodus uit, en toont `Get-NetAdapter` de status `Up` (Linux: `nmcli radio wifi` meldt `enabled`, `rfkill list` geen blokkade)? Ja -> ga naar stap 2. Nee -> schakel in; start `wlansvc` als de service gestopt is.
2. **Is het netwerk zichtbaar?** `netsh wlan show networks` (Linux: `nmcli device wifi list`) toont de SSID? Ja -> ga naar stap 3. Nee -> te ver weg, verborgen SSID of 5 GHz niet ondersteund; probeer dichterbij en op een ander punt.
3. **Hoe sterk is het signaal?** `netsh wlan show interfaces` toont bij Signal een laag percentage? Ja -> zwak signaal; verplaats de pc of meld een dekkingsprobleem. Nee -> ga naar stap 4.
4. **Verbinden lukt niet (authenticatie)?** Is het wachtwoord onlangs gewijzigd, of werkt het netwerk met bedrijfsaccount (WPA2-Enterprise)? Ja -> het opgeslagen profiel is mogelijk verouderd: verwijder het profiel (`netsh wlan delete profile`) en maak opnieuw verbinding; bij bedrijfsnetwerk controleer account en certificaat. Nee -> ga naar stap 5.
5. **Verbonden maar geen internet?** Controleer `ipconfig /all`: een 169.254-adres wijst op DHCP (zie DHCP-artikel); een geldig adres zonder internet wijst op gateway of DNS (zie artikel geen internet). Lost dit het op? Ja -> klaar. Nee -> ga naar stap 6.
6. **Wegvallen of traag?** Genereer `wlanreport` en kijk welke sessies faalden en waarom. Bij clients met hetzelfde patroon: escaleer naar netwerkbeheer (kanaal, bandbreedte, accesspoint). Bij één client: werk de driver bij volgens beleid. Opgelost? Ja -> noteer. Nee -> escaleer met rapport, tijdstip en locatie.

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `netsh wlan show interfaces` | Toont verbonden netwerk, signaal, radio type en kanaal |
| `netsh wlan show networks mode=bssid` | Toont zichtbare netwerken met accesspoints |
| `netsh wlan show wlanreport` | Maakt een HTML-rapport met recente verbindingsgeschiedenis |
| `netsh wlan delete profile name=` | Verwijdert een opgeslagen profiel |
| `nmcli device wifi list` | Toont Wi-Fi-netwerken in de buurt |

## Voorbeeld

```text output
    Name                   : Wi-Fi
    State                  : connected
    SSID                   : Contoso-Corp
    Network type           : Infrastructure
    Radio type             : 802.11ac
    Authentication         : WPA2-Enterprise
    Channel                : 36
    Signal                 : 38%
```

Signaal van 38 procent in combinatie met regelmatig wegvallen duidt op een dekkingsprobleem op die plek; vraag naar de locatie en meld dit aan netwerkbeheer.

## Verwachte uitvoer

- `State : connected` met een SSID en een signaalpercentage betekent dat de verbinding bestaat.
- `State : disconnected` betekent dat er geen verbinding is.
- Het wlanreport geeft een overzicht van verbindingssessies en redenen voor verbreken.

## Veelvoorkomende fouten

- Het wachtwoord is gewijzigd maar het oude profiel blijft in gebruik.
- Alleen 2,4 GHz is beschikbaar, terwijl de pc 5 GHz verwacht (of andersom).
- Verbinding met gasten-Wi-Fi vraagt eerst om een inlogpagina; zonder die pagina lijkt er geen internet.
- Privé- of willekeurig hardwareadres wordt geblokkeerd door een netwerk met MAC-filter: dit komt voor bij netwerken die toestellen op hardwareadres toelaten.
- De melding "Kan geen verbinding maken met dit netwerk" zonder verdere info: gebruik `wlanreport`.

## Controle achteraf

- `netsh wlan show interfaces` toont `connected` met een bruikbaar signaal.
- `ping` naar de gateway en een extern doel lukt, en de verbinding blijft stabiel gedurende een testperiode.

## Waarschuwingen

> [!WAARSCHUWING] `netsh wlan show profile name="..." key=clear` toont het opgeslagen Wi-Fi-wachtwoord in leesbare tekst. Gebruik dit alleen met toestemming van de eigenaar en zet het wachtwoord nooit in een ticket.

> [!TIP] Meld het exacte tijdstip en de plek van het probleem in het ticket; zonder dat kan netwerkbeheer de accesspoint-logboeken niet doorzoeken.
---
id: logs-verzamelen-interpreteren
title: Logs verzamelen en interpreteren
category: servicedesk
subcategory: Logboeken
description: Hoe je Windows- en Linux-logboeken gericht verzamelt en leest: filteren op tijd en niveau, de eerste fout vinden, en bewijs veilig meesturen bij een escalatie.
kind: procedure
platform: Windows 10/11, Windows Server, Linux (systemd)
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: gemiddeld
tech: [PowerShell, CMD, Event Viewer, journalctl]
tags: [logs, logboek, event viewer, logboeken, Get-WinEvent, wevtutil, journalctl, gpresult, event id, gebeurtenis, evtx, systeemlogboek, syslog, log verzamelen, loganalyse, windowsupdate log]
wp: [B1-K1-W1, B1-K2-W2, P2-K2-W2]
related: [service-start-niet-diagnosepad, aanmelden-domeinverbinding-diagnosepad, trage-pc-diagnosepad, blauw-scherm-stopcodes, oplossing-documenteren-escaleren, dns-werkt-niet-diagnosepad, event-viewer-get-winevent-wevtutil, linux-systemctl-journalctl, linux-troubleshooting-logs]
rights: Application en System lezen meestal zonder verhoogde rechten; Security-logboek en exporteren vragen Administrator of leesrechten
status: official
errorcodes: [41, 1000, 1001, 1002, 1074, 4624, 4625, 6005, 6006, 6008]
source: Get-WinEvent | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.diagnostics/get-winevent | official | PowerShell-documentatie, niet live gecontroleerd (2026-12)
source: wevtutil | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/wevtutil | official | Windows Server documentatie, niet live gecontroleerd (2026-12)
source: gpresult | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/gpresult | official | Windows Server documentatie, niet live gecontroleerd (2026-12)
source: journalctl | https://www.freedesktop.org/software/systemd/man/latest/journalctl.html | official | systemd-handleiding
---
## Doel

Gericht logboeken verzamelen en lezen. Je zoekt niet de eerste rode regel, maar de eerste fout vlak voor het moment van het probleem, en je neemt precies genoeg bewijs mee voor de volgende persoon.

## Wanneer gebruik je dit?

- Een diagnosepad vraagt om gebeurtenissen (service start niet, aanmelden mislukt, blauw scherm).
- Een storing is al opgelost, maar je wilt de oorzaak aantonen.
- Je moet bewijs meesturen naar tweedelijns support of een leverancier.

## Procedure

1. Leg de tijd van het probleem vast met tijdzone (de gebruiker zegt "rond tien uur").
2. Bepaal welk logboek past: System voor services en stuurprogramma's, Application voor programma's, Security voor aanmeldingen, en het logboek van de toepassing zelf.
3. Filter op tijdvenster en niveau en bekijk de gebeurtenissen vlak vóór het symptoom.
4. Noteer per relevante gebeurtenis: tijd, bron (provider), ID en de kernzin van het bericht.
5. Zoek naar herhalingen en oorzaken: een fout die steeds terugkomt, of een eerdere fout waar de rest uit volgt.
6. Exporteer of kopieer het bewijs en verwijder wat niet nodig is.

## Commando's

Windows, laatste fouten en waarschuwingen in System (niveau 1 kritiek, 2 fout, 3 waarschuwing, 4 informatie):

```powershell safe
Get-WinEvent -FilterHashtable @{ LogName='System'; Level=1,2,3; StartTime=(Get-Date).AddHours(-4) } -MaxEvents 50 | Select-Object TimeCreated, ProviderName, Id, LevelDisplayName, Message
```

Op bron en ID filteren:

```powershell safe
Get-WinEvent -FilterHashtable @{ LogName='System'; ProviderName='Service Control Manager'; Id=7000,7001,7031 } -MaxEvents 20
```

Beschikbare logboeken en grootte:

```powershell safe
Get-WinEvent -ListLog * | Where-Object { $_.RecordCount -gt 0 } | Select-Object LogName, RecordCount | Sort-Object RecordCount -Descending | Select-Object -First 15
```

Logboek exporteren (schrijft een bestand; Administrator):

```cmd change admin
wevtutil epl System C:\Temp\system.evtx
```

Een snelle tekstweergave met `wevtutil`:

```cmd safe
wevtutil qe System /c:20 /rd:true /f:text
```

Groepsbeleid en updates:

```cmd change
gpresult /h C:\Temp\gpresult.html /f
```

```powershell change
Get-WindowsUpdateLog
```

Linux (systemd):

```bash safe
journalctl -p err -b
journalctl -u ssh --since "1 hour ago"
journalctl --since "2026-12-01 09:00" --until "2026-12-01 10:00"
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `-FilterHashtable` | Filtert snel op logboek, niveau, ID, bron en tijd |
| `-MaxEvents` | Beperkt het aantal teruggegeven gebeurtenissen |
| `wevtutil qe /c:20 /rd:true` | Toont de 20 laatste gebeurtenissen, nieuwste eerst |
| `wevtutil epl` | Exporteert een logboek naar een .evtx-bestand |
| `journalctl -p err -b` | Fouten uit de huidige opstart |
| `gpresult /h` | Schrijft het resultaat van groepsbeleid naar een HTML-bestand |

## Voorbeeld

Een gebruiker meldt dat de pc rond 09:12 opnieuw opstartte.

```text output
TimeCreated          ProviderName            Id LevelDisplayName
-----------          ------------            -- ----------------
01-12-2026 09:12:40  Microsoft-Windows-Kernel-Power  41 Critical
01-12-2026 09:12:51  EventLog              6008 Error
```

Gebeurtenis 41 en 6008 samen wijzen erop dat het systeem niet netjes is afgesloten (stroomuitval, crash of harde reset). Kijk daarna naar de gebeurtenissen kort daarvoor, en volg bij een blauw scherm het artikel over stopcodes.

## Verwachte uitvoer

Gebeurtenissen die je vaak tegenkomt:

| ID | Logboek | Betekenis |
|---|---|---|
| 41 | System (Kernel-Power) | Het systeem is opnieuw gestart zonder eerst netjes af te sluiten |
| 1074 | System | Een proces of gebruiker heeft afsluiten of herstarten gestart |
| 6005 | System (EventLog) | De logboekservice is gestart; vrijwel gelijk aan het opstarten |
| 6006 | System (EventLog) | De logboekservice is gestopt; hoort bij een nette afsluiting |
| 6008 | System (EventLog) | De vorige afsluiting was onverwacht |
| 1000 | Application | Een toepassing is vastgelopen (Application Error) |
| 1002 | Application | Een toepassing reageert niet meer (Application Hang) |
| 1001 | Application | Windows Error Reporting heeft een foutrapport gemaakt |
| 4624 | Security | Aanmelding geslaagd |
| 4625 | Security | Aanmelding mislukt |

## Veelvoorkomende fouten

- Elke fout als oorzaak zien: een systeem heeft altijd enkele foutmeldingen die niets met het probleem te maken hebben. Vergelijk met het tijdstip van het symptoom.
- Het verkeerde logboek lezen: een service-storing staat in System, niet in Application.
- Tijdzone vergeten: logboeken gebruiken lokale tijd, serverlogboeken soms UTC.
- Op berichttekst zoeken terwijl de tekst vertaald is: zoek op ID en bron.
- `Get-EventLog` gebruiken: dit is een oudere cmdlet voor Windows PowerShell; gebruik `Get-WinEvent`.

## Controle achteraf

- Het bewijs in het ticket bevat tijd, bron, ID en kernzin van de relevante gebeurtenissen.
- Een exportbestand is aangemaakt en staat op een veilige plaats.

## Waarschuwingen

> [!WAARSCHUWING] Logboeken bevatten gebruikersnamen, computernamen, IP-adressen en soms geheimen. Deel exports alleen via een goedgekeurd kanaal en haal wachtwoorden, tokens en persoonsgegevens weg die niet nodig zijn.

> [!WAARSCHUWING] Wis nooit een logboek om "ruimte te maken" of "opnieuw te beginnen"; dat vernietigt bewijs en kan in strijd zijn met beleid.

> [!INFO] Het Security-logboek is gevoelig. Gebruik het alleen voor het doel van het ticket, en laat vermoedens van misbruik (veel 4625-meldingen) door securitybeheer onderzoeken.
---
id: oplossing-documenteren-escaleren
title: Oplossing documenteren en escaleren
category: servicedesk
subcategory: Documenteren en escaleren
description: Ticketsjabloon voor het vastleggen van oorzaak, oplossing, verificatie en terugkoppeling aan de gebruiker, plus criteria en een overdrachtsformat voor escalatie.
kind: template
platform: Platformonafhankelijk
version: Niet versiegebonden
difficulty: beginner
tech: [Ticketing, Documentatie]
tags: [ticket, ticketsjabloon, documenteren, escaleren, escalatie, oorzaak, oplossing, verificatie, terugkoppeling, overdracht, tweedelijns, incident, servicedesk, kennisartikel, afsluiten melding]
wp: [B1-K1-W1, B1-K1-W2, B1-K2-W2]
related: [dns-werkt-niet-diagnosepad, geen-internet-diagnosepad, dhcp-probleem-169-254-diagnosepad, aanmelden-domeinverbinding-diagnosepad, printerproblemen-diagnosepad, service-start-niet-diagnosepad, trage-pc-diagnosepad, toegang-geweigerd-rechten-diagnosepad, vpn-problemen-diagnosepad, wifi-problemen-diagnosepad, logs-verzamelen-interpreteren, wijzigingsbeheer-rfc-sjabloon, incidentrespons-fasen]
rights: Geen verhoogde rechten nodig
status: unverified
errorcodes: []
---
## Doel

Een melding zo vastleggen en afsluiten dat een collega (of jijzelf over een half jaar) kan zien wat er was, wat de oorzaak was, wat er gedaan is en dat het werkt. Daarnaast: een escalatie die tweedelijns niet hoeft over te doen.

## Wanneer gebruik je dit?

- Aan het einde van elk diagnosepad voordat je een melding sluit.
- Op het moment dat je besluit te escaleren.
- Bij een melding die terugkomt: dan is een goede eerdere beschrijving goud waard.

## Sjabloon

Kopieer en vul in. Laat een veld niet leeg; schrijf "onbekend" of "niet van toepassing".

```text
SAMENVATTING
Een zin: wat werkt niet, voor wie, sinds wanneer.

MELDER EN APPARAAT
Gebruiker, locatie, afdeling, apparaatnaam, besturingssysteem en versie.

IMPACT EN URGENTIE
Hoeveel gebruikers, welk proces geraakt, werkt er een omweg?

SYMPTOMEN
Exacte foutmelding (letterlijk overnemen), foutcode, tijdstip en wat er net gewijzigd was.

UITGEVOERDE STAPPEN
Per stap: wat is gedaan, het resultaat. Verwijs naar het diagnosepad dat gevolgd is.

OORZAAK
Wat bleek de oorzaak? Wanneer onzeker: "vermoedelijk" en waarom.

OPLOSSING
Wat is gewijzigd, waar, door wie. Noteer ook wat niet is gewijzigd.

VERIFICATIE
Hoe is gecontroleerd dat het werkt? Meting of test, en door wie bevestigd.

TERUGKOPPELING AAN GEBRUIKER
Wat is verteld, wanneer en hoe. Heeft de gebruiker bevestigd dat het is opgelost?

VERVOLG
Preventie, kennisartikel, wijzigingsverzoek, of nader onderzoek nodig?
```

## Escalatie

Escaleer wanneer een van deze waar is:

- Meerdere gebruikers of een hele locatie zijn geraakt.
- De oplossing vraagt rechten die jij niet hebt (servers, netwerkapparatuur, Active Directory).
- Je vermoedt een beveiligingsincident (onbekende aanmeldingen, ransomware-melding, gestolen apparaat). Dit is geen gewone storing; volg de incidentprocedure van de organisatie.
- De afgesproken tijd (SLA) dreigt te verlopen.
- Je hebt het diagnosepad doorlopen zonder oorzaak.

Een goede overdracht bevat in elk geval:

1. De samenvatting en impact in één alinea.
2. Wat je al uitgesloten hebt en hoe (met uitvoer van commando's).
3. Exacte foutmeldingen, foutcodes, gebeurtenis-ID's en tijdstippen.
4. Wat de gebruiker kan en niet kan, en welke omweg er is.
5. Contactgegevens van de gebruiker en afspraken over bereikbaarheid.
6. Wat je van de ontvanger verwacht.

## Voorbeeld

```text
SAMENVATTING
Jan de Vries (Financien) kan sinds 08:30 geen interne sites openen. Internet werkt.

IMPACT EN URGENTIE
1 gebruiker, geen omweg, boekhouding kan niet worden bijgewerkt. Hoog.

UITGEVOERDE STAPPEN
DNS-diagnosepad gevolgd. ping 1.1.1.1 lukt, ping intranet.contoso.local niet.
nslookup naar 10.10.1.10: time-out. nslookup naar 10.10.1.11: antwoord.

OORZAAK
Eerste DNS-server dc01 reageert niet op DNS.

OPLOSSING
Doorgestuurd naar serverbeheer. Tijdelijk de tweede DNS-server als eerste ingesteld.

VERIFICATIE
Intranet geopend op naam; gebruiker bevestigt om 09:05.

TERUGKOPPELING AAN GEBRUIKER
Telefonisch om 09:05 gemeld dat het werkt en dat een definitieve oplossing volgt.
```

## Veelvoorkomende fouten

- "Opgelost" zonder verificatie of bevestiging van de gebruiker.
- Alleen de oplossing noteren, niet de oorzaak: het probleem komt dan terug en niemand ziet het patroon.
- Een ticket sluiten terwijl de gebruiker nog niet is geïnformeerd.
- Wachtwoorden of toegangsgegevens in het ticket zetten.
- Escaleren met "werkt niet, graag oppakken".

## Controle achteraf

- Een andere collega kan de oorzaak en de oplossing begrijpen zonder terug te bellen.
- De gebruiker heeft de oplossing bevestigd of een tweede poging is aantoonbaar gedaan.

## Waarschuwingen

> [!WAARSCHUWING] Neem geen wachtwoorden, toegangscodes of persoonsgegevens over die niet nodig zijn in een ticket; tickets zijn voor veel mensen leesbaar.

> [!INFO] Dit sjabloon is een praktijkopzet zonder externe bron. Pas het aan op het ticketsysteem en de werkafspraken van jouw organisatie.
---
id: windows-foutcodes-hresult-win32
title: Windows-foutcodes lezen: HRESULT en Win32
category: servicedesk
subcategory: Foutmeldingen en foutcodes
description: Naslag om foutcodes zoals 0x80070005, 0x80070002 en 0x80070057 om te zetten naar een begrijpelijke betekenis, met veelgebruikte codes en hoe je ze zelf vertaalt.
kind: reference
platform: Windows 10/11, Windows Server
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: gemiddeld
tech: [CMD, PowerShell, Windows]
tags: [foutcode, foutmelding, hresult, win32, 0x80070005, 0x80070002, 0x80070003, 0x80070057, 0x80070020, 0x80070070, 0x80004005, windows fout, error code, net helpmsg, hexadecimaal, windows update fout]
wp: [B1-K1-W1, B1-K1-W2]
related: [toegang-geweigerd-rechten-diagnosepad, net-use-systeemfouten-5-53-67-1219-1326, service-start-niet-diagnosepad, logs-verzamelen-interpreteren, blauw-scherm-stopcodes, oplossing-documenteren-escaleren, exitcodes-foutafhandeling]
rights: Geen verhoogde rechten nodig
status: practice
errorcodes: [0x80070005, 0x80070002, 0x80070003, 0x80070057, 0x80070020, 0x80070070, 0x8007000E, 0x80004005]
source: net helpmsg | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/net-helpmsg | unverified | Windows Server documentatie, niet live gecontroleerd (2026-12)
source: Win32 foutcodes (System Error Codes) | https://learn.microsoft.com/en-us/windows/win32/debug/system-error-codes | official | Microsoft-documentatie; diepe link, controleer de pagina voor de actuele lijst
---
## Doel

Een foutcode omzetten in een begrijpelijke betekenis en een eerste richting. Veel Windows-fouten met een code van het type `0x8007xxxx` bevatten een gewone Win32-foutcode. Zodra je die eruit haalt, kun je hem opzoeken of laten vertalen.

## Wanneer gebruik je dit?

- Een gebruiker toont een scherm met een code zoals `0x80070005`.
- Windows Update, een installatie, een back-up of een netwerkactie mislukt met alleen een code.
- Je ziet in een logboek een getal of hexadecimale code en wilt de betekenis weten.

## Hoe een HRESULT is opgebouwd

Een HRESULT is een 32-bits getal. De code `0x8007xxxx` is een Win32-fout verpakt als HRESULT: de laatste vier hexadecimale cijfers (`xxxx`) zijn het Win32-foutnummer. Zo is `0x80070005` gelijk aan Win32-fout 5 ("Access is denied"), en `0x80070057` gelijk aan fout 87 ("The parameter is incorrect").

## Commando's

Een Win32-foutnummer (decimaal) vertalen:

```cmd safe
net helpmsg 5
net helpmsg 87
```

Het Win32-deel uit een HRESULT halen en de tekst opvragen:

```powershell safe
$hr = 0x80070057
$win32 = $hr -band 0xFFFF
$win32
(New-Object System.ComponentModel.Win32Exception([int]$win32)).Message
```

## Veelgebruikte codes

| HRESULT | Win32-nummer | Betekenis | Eerste controle |
|---|---|---|---|
| 0x80070002 | 2 | Bestand niet gevonden | Bestaat het pad of bestand nog, juiste naam? |
| 0x80070003 | 3 | Pad niet gevonden | Bestaat de map, is een netwerkpad of station niet verbonden? |
| 0x80070005 | 5 | Toegang geweigerd | Rechten, uitvoering met verhoogde rechten, bestand in gebruik; zie artikel over toegang geweigerd |
| 0x8007000E | 14 | Onvoldoende geheugen | Vrij werkgeheugen of een geheugenlek |
| 0x80070020 | 32 | Bestand in gebruik door een ander proces | Welk programma houdt het bestand vast? |
| 0x80070035 | 53 | Netwerkpad niet gevonden | Naam, DNS, bereikbaarheid; zie artikel over net use |
| 0x80070057 | 87 | De parameter is onjuist | Zie hieronder |
| 0x80070070 | 112 | Onvoldoende schijfruimte | Vrije ruimte op het doelstation |
| 0x80004005 | niet van toepassing | Onbepaalde fout (E_FAIL) | Te algemeen; zoek in het logboek naar de bron |

Bij `0x80070057` (parameter onjuist) is de melding algemeen: er is een ongeldige waarde of ongeldig pad doorgegeven aan een onderdeel van Windows. De oorzaak verschilt per situatie, bijvoorbeeld bij een installatie, een back-up of een schijfbewerking. Kijk in het logboek van de toepassing of in `Application` en `System` welke bewerking het was, en controleer pad, schijf en invoer.

> [!VERIFIEER] Foutcodes van Windows Update (het type 0x8024xxxx) en codes zoals 0x800f0922 zijn bewust niet opgenomen. Zoek ze op in de officiële Microsoft-documentatie voordat je een oorzaak noemt.

## Voorbeeld

```text output
C:\> net helpmsg 5

Access is denied.
```

Een gebruiker ziet `0x80070005` bij het opslaan van een bestand in een bedrijfsmap. De code betekent "toegang geweigerd": ga naar het diagnosepad voor toegang en rechten.

## Verwachte uitvoer

- `net helpmsg` geeft de Engelstalige of lokale tekst die bij het Win32-nummer hoort.
- De PowerShell-regel geeft het Win32-nummer (87) en de tekst terug. De taal van de tekst volgt de taalinstellingen van Windows.

## Veelvoorkomende fouten

- De code als decimaal getal lezen: `0x` betekent hexadecimaal.
- `net helpmsg` met de volledige HRESULT gebruiken: gebruik alleen het Win32-nummer.
- Denken dat dezelfde code overal dezelfde oorzaak heeft: de code zegt "wat", niet "waarom".
- Een foutcode googelen zonder te kijken in het logboek: vaak staat daar de bron en context.

## Controle achteraf

- Je hebt de code in het ticket genoteerd met zowel HRESULT als Win32-nummer en de betekenis.
- Je hebt de volgende stap gekozen op basis van de context, niet alleen van de code.

## Waarschuwingen

> [!WAARSCHUWING] Pas geen registerwaarden of beveiligingsinstellingen aan op basis van een forumbericht over een foutcode. Controleer de oplossing in officiële documentatie.

> [!TIP] Noteer bij foutmeldingen altijd de exacte tekst, de code en het tijdstip.
---
id: net-use-systeemfouten-5-53-67-1219-1326
title: Netwerkshare-fouten bij net use: 5, 53, 67, 1219 en 1326
category: servicedesk
subcategory: Foutmeldingen en foutcodes
description: Betekenis en eerste controle van veelvoorkomende systeemfouten bij het koppelen van netwerkshares met net use, zoals 5, 53, 67, 1219 en 1326.
kind: troubleshooting
platform: Windows 10/11
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: gemiddeld
tech: [CMD, PowerShell, SMB, DNS]
tags: [net use, systeemfout 5, systeemfout 53, systeemfout 67, systeemfout 1219, systeemfout 1326, netwerkstation, netwerkschijf koppelen, share koppelen, netwerkpad niet gevonden, meerdere verbindingen, smb, windows foutcode, system error]
wp: [B1-K1-W1, B1-K1-W2, B1-K2-W2]
related: [toegang-geweigerd-rechten-diagnosepad, dns-werkt-niet-diagnosepad, aanmelden-domeinverbinding-diagnosepad, windows-foutcodes-hresult-win32, logs-verzamelen-interpreteren, oplossing-documenteren-escaleren, printerproblemen-diagnosepad, netwerkshares-net-use-smbshare, ntfs-rechten-icacls]
rights: Geen verhoogde rechten voor het koppelen van een share als gebruiker; Administrator voor serverkant
status: official
errorcodes: [5, 53, 67, 85, 1219, 1326]
source: net use | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/net-use | official | Windows Server documentatie, niet live gecontroleerd (2026-12)
source: Get-SmbMapping | https://learn.microsoft.com/en-us/powershell/module/smbshare/get-smbmapping | official | PowerShell-documentatie, niet live gecontroleerd (2026-12)
source: Test-NetConnection | https://learn.microsoft.com/en-us/powershell/module/nettcpip/test-netconnection | official | PowerShell-documentatie, niet live gecontroleerd (2026-12)
---
## Doel

Snel bepalen wat een systeemfout van `net use` betekent en welke controle daarbij hoort. Elke fout wijst op een eigen laag: toegang, naam, share-naam of aanmeldgegevens.

## Wanneer gebruik je dit?

- Een netwerkschijf koppelen mislukt met "System error NN has occurred."
- Een aanmeldscript of GPO koppelt geen schijf meer.
- Een gebruiker kan een UNC-pad (`\\server\share`) niet openen.

## Commando's

Huidige verbindingen en netwerkcontrole:

```cmd safe
net use
```

```powershell safe
Get-SmbMapping
Resolve-DnsName fs01.contoso.local
Test-NetConnection -ComputerName fs01.contoso.local -Port 445
```

Een share koppelen. Zonder wachtwoord op de opdrachtregel: `net use` vraagt er dan zelf om.

```cmd change
net use Z: \\fs01.contoso.local\Team
net use \\fs01.contoso.local\Team /user:CONTOSO\jan.devries
```

Een verbinding verbreken (wijzigt alleen de verbinding):

```cmd change
net use Z: /delete
```

## Diagnosepad

1. **Welke fout?** Lees het systeemfoutnummer en ga naar de bijbehorende stap: 53 of 67 -> stap 2, 5 -> stap 4, 1219 -> stap 5, 1326 -> stap 6, 85 -> stap 7.
2. **Naam oplossen**: geeft `Resolve-DnsName` het juiste IP-adres? Ja -> ga naar stap 3. Nee -> volg het DNS-diagnosepad. Werkt `net use` wel op IP-adres (`\\10.10.1.30\Team`), dan is de naamresolutie de oorzaak.
3. **Bereikbaarheid**: geeft `Test-NetConnection -Port 445` `TcpTestSucceeded : True`? Ja -> klopt de sharenaam? Fout 67 geeft aan dat de sharenaam niet bestaat: controleer spelling en of de share nog gedeeld wordt. Nee -> de server is uit, het netwerk of een firewall blokkeert poort 445.
4. **Toegang geweigerd (fout 5)**: de server weigert de toegang; ga naar het artikel over toegang en rechten.
5. **Meerdere verbindingen (fout 1219)**: heeft de gebruiker al een verbinding met dezelfde server onder een andere gebruikersnaam? Ja -> verbreek de bestaande verbinding(en) met die server (`net use \\server\share /delete`) en maak één verbinding met de gewenste referenties. Nee -> controleer `net use` op verborgen verbindingen.
6. **Aanmeldgegevens (fout 1326)**: de gebruikersnaam of het wachtwoord is onjuist. Is het wachtwoord onlangs gewijzigd, is het account geblokkeerd, of typt de gebruiker `CONTOSO\naam`? Ja -> corrigeer of controleer het account via het aanmeldartikel. Nee -> test met een ander account.
7. **Stationsletter bezet (fout 85)**: gebruik een andere letter of verbreek de bestaande koppeling.

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `net use Z: \\server\share` | Koppelt een share aan een stationsletter |
| `/user:DOMEIN\naam` | Gebruikt specifieke aanmeldgegevens |
| `/delete` | Verbreekt een verbinding |
| `/persistent:yes` | Onthoudt de verbinding na afmelden |

## Voorbeeld

```text output
C:\> net use Z: \\fs01\Team
System error 53 has occurred.

The network path was not found.
```

`Resolve-DnsName fs01` geeft geen antwoord, `Resolve-DnsName fs01.contoso.local` wel: het DNS-achtervoegsel ontbreekt. Gebruik de volledige naam (FQDN) of corrigeer het zoekachtervoegsel.

## Verwachte uitvoer

| Fout | Betekenis |
|---|---|
| 5 | Toegang geweigerd |
| 53 | Het netwerkpad is niet gevonden |
| 67 | De netwerknaam is niet gevonden; meestal bestaat de sharenaam niet |
| 85 | De lokale apparaatnaam (stationsletter) is al in gebruik |
| 1219 | Meerdere verbindingen met dezelfde server onder verschillende gebruikersnamen zijn niet toegestaan |
| 1326 | De gebruikersnaam of het wachtwoord is onjuist |

Een geslaagde koppeling geeft "The command completed successfully."

## Veelvoorkomende fouten

- Verbinden op IP-adres in plaats van op naam werkt, maar gebruikt andere authenticatie dan Kerberos; gebruik de naam voor normaal gebruik.
- Vergeten dat een stationsletter per gebruiker is: een script als ander account ziet de verbindingen van de gebruiker niet.
- Een wachtwoord in een script zetten: het blijft leesbaar in het bestand.
- `net use * /delete` uitvoeren zonder te weten welke verbindingen er zijn: dit verbreekt alle koppelingen.

## Controle achteraf

- `net use` toont `OK` voor de koppeling.
- De gebruiker kan een bestand in de share openen.
- Bij een script: afmelden en aanmelden toont de koppeling opnieuw.

## Waarschuwingen

> [!WAARSCHUWING] Zet nooit wachtwoorden in `net use`-opdrachten in scripts of tickets. Laat `net use` om het wachtwoord vragen.

> [!INFO] Poort 445 (SMB) hoort niet vanaf het internet bereikbaar te zijn. Een geblokkeerde poort 445 buiten het kantoor is meestal gewenst gedrag; gebruik de VPN.
---
id: blauw-scherm-stopcodes
title: Blauw scherm: veelvoorkomende stopcodes
category: servicedesk
subcategory: Foutmeldingen en foutcodes
description: Overzicht van veelvoorkomende Windows-stopcodes bij een blauw scherm, wat ze globaal betekenen en welke gegevens je verzamelt voordat je escaleert.
kind: reference
platform: Windows 10/11
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: gevorderd
tech: [PowerShell, CMD, Windows, Dumpbestanden]
tags: [blauw scherm, bsod, stopcode, bug check, blue screen, crash, systeemcrash, CRITICAL_PROCESS_DIED, INACCESSIBLE_BOOT_DEVICE, IRQL_NOT_LESS_OR_EQUAL, PAGE_FAULT_IN_NONPAGED_AREA, minidump, kernel-power 41]
wp: [B1-K1-W1, B1-K1-W3, B1-K2-W2]
related: [logs-verzamelen-interpreteren, trage-pc-diagnosepad, windows-foutcodes-hresult-win32, service-start-niet-diagnosepad, oplossing-documenteren-escaleren, wsrv-troubleshoot-sfc-dism-component-store, systeeminformatie-drivers, event-viewer-get-winevent-wevtutil]
rights: Logboeken lezen en dumpbestanden verzamelen vraagt Administrator
status: general
errorcodes: [0x0000000A, 0x00000050, 0x0000007B, 0x000000EF, 0x0000001A, 0x0000003B, 0x00000124, 0x00000133, 0x00000139, 0x0000009F]
source: Bug Check Code Reference | https://learn.microsoft.com/en-us/windows-hardware/drivers/debugger/bug-check-code-reference2 | unverified | Diepe link niet opnieuw gecontroleerd; zoek de actuele pagina op learn.microsoft.com
---
## Doel

Bij een blauw scherm de stopcode kunnen lezen, een eerste richting kiezen en bruikbare gegevens verzamelen voor tweedelijns of een leverancier. Een stopcode is een aanwijzing, geen vonnis: dezelfde code kan een driver, geheugen of schijf als oorzaak hebben.

## Wanneer gebruik je dit?

- Een pc toont een blauw scherm met een foutnaam (Windows 10 en 11 tonen een stopcode als tekst en vaak een QR-code).
- Een pc start spontaan opnieuw op en het logboek toont gebeurtenis 41 of 6008.
- Een pc start niet meer op na een update of een hardwarewijziging.

## Commando's

Eerst kijken wat er gebeurd is (alleen lezen):

```powershell safe admin
Get-WinEvent -FilterHashtable @{ LogName='System'; Id=41,6008 } -MaxEvents 10 | Select-Object TimeCreated, Id, ProviderName, Message
```

Dumpbestanden bekijken. De standaardlocaties zijn `C:\Windows\Minidump` (kleine dumps) en `C:\Windows\MEMORY.DMP` (volledige of kernel-dump):

```powershell safe admin
Get-ChildItem C:\Windows\Minidump -ErrorAction SilentlyContinue | Select-Object Name, Length, LastWriteTime
Get-Item C:\Windows\MEMORY.DMP -ErrorAction SilentlyContinue | Select-Object Name, Length, LastWriteTime
```

Controle van het geheugen en systeembestanden:

```cmd safe admin
mdsched.exe
```

```cmd change admin
sfc /scannow
DISM /Online /Cleanup-Image /RestoreHealth
```

## Diagnosepad

1. **Noteer de stopcode en wat er gebeurde**: de tekst (bijvoorbeeld `CRITICAL_PROCESS_DIED`) en de handeling vlak ervoor (update, nieuwe driver, nieuw apparaat). Eenmalig of herhaald? Eenmalig -> controleer na een herstart enkele dagen of het terugkomt. Herhaald -> ga naar stap 2.
2. **Is er een recente wijziging?** Windows-update, driverupdate, nieuwe hardware of software? Ja -> maak die ongedaan volgens beleid (bijvoorbeeld de update of driver terugdraaien, nieuw apparaat loskoppelen) en test opnieuw. Nee of geen verbetering -> ga naar stap 3.
3. **Systeembestanden**: voer `sfc /scannow` en `DISM /Online /Cleanup-Image /RestoreHealth` uit (Administrator). Lost dit het op? Ja -> noteer. Nee -> ga naar stap 4.
4. **Hardware**: test het geheugen met `mdsched.exe` (Windows-geheugendiagnose), controleer de schijfstatus met `Get-PhysicalDisk` en let op temperatuur en voeding. Is er een fout? Ja -> vervang de defecte component. Nee -> ga naar stap 5.
5. **Dump en escalatie**: verzamel de dumpbestanden, de stopcode, tijdstippen van gebeurtenis 41 en de recente wijzigingen; escaleer. Een beheerder kan de dump analyseren met een debugger (bijvoorbeeld WinDbg met `!analyze -v`).

## Parameters

| Stopcode | Hex | Globale richting |
|---|---|---|
| IRQL_NOT_LESS_OR_EQUAL | 0x0000000A | Een driver of onderdeel benadert geheugen op een ongeldig moment; vaak driver of geheugen |
| PAGE_FAULT_IN_NONPAGED_AREA | 0x00000050 | Ongeldige verwijzing naar geheugen; driver, geheugen of beveiligingssoftware |
| MEMORY_MANAGEMENT | 0x0000001A | Fout in geheugenbeheer; geheugen of driver |
| SYSTEM_SERVICE_EXCEPTION | 0x0000003B | Uitzondering bij een systeemaanroep; vaak driver |
| INACCESSIBLE_BOOT_DEVICE | 0x0000007B | Windows kan de opstartschijf niet benaderen; opslagdriver, schijf of controllerinstelling |
| CRITICAL_PROCESS_DIED | 0x000000EF | Een kritiek systeemproces is gestopt; systeembestanden of driver |
| WHEA_UNCORRECTABLE_ERROR | 0x00000124 | Hardwarefout gemeld door het systeem; processor, geheugen, schijf of voeding |
| DPC_WATCHDOG_VIOLATION | 0x00000133 | Een driver blijft te lang bezig; vaak driver of firmware |
| KERNEL_SECURITY_CHECK_FAILURE | 0x00000139 | Een interne controle is mislukt; driver of geheugen |
| DRIVER_POWER_STATE_FAILURE | 0x0000009F | Een driver reageert niet bij stroombeheer (slaapstand, sluimerstand) |

> [!VERIFIEER] De globale richting is een algemene aanwijzing. Controleer in de Microsoft-documentatie over de stopcode wat de exacte betekenis is voordat je een oorzaak in een ticket noteert.

## Voorbeeld

Een pc start spontaan op. Het System-logboek toont bij de herstart gebeurtenis 41 (Kernel-Power) en 6008. De gebruiker meldt een blauw scherm met `CRITICAL_PROCESS_DIED`. Dit gebeurde direct na een grote Windows-update. Stappen: eerst `sfc /scannow` en `DISM`, vervolgens de update bekijken. Blijft het terugkomen, dan verzamel je het dumpbestand en escaleer je.

## Verwachte uitvoer

```text output
TimeCreated          Id ProviderName                     Message
-----------          -- ------------                     -------
01-12-2026 09:12:40  41 Microsoft-Windows-Kernel-Power   The system has rebooted without cleanly shutting down first.
```

Een dumpbestand in `C:\Windows\Minidump` met een tijd rond het blauwe scherm bevestigt dat Windows een dump schreef.

## Veelvoorkomende fouten

- De QR-code of stopcode niet noteren voordat de pc herstart.
- Alleen op de naam googelen en een driver "bijwerken" van een willekeurige site.
- Geheugentest overslaan: een defect geheugenmodule geeft wisselende stopcodes.
- Dumpbestanden vergeten mee te sturen bij escalatie.

## Controle achteraf

- De pc blijft enkele dagen stabiel; er verschijnen geen nieuwe 41- of 6008-gebeurtenissen.
- Je hebt de stopcode, de oorzaak (of vermoeden) en de uitgevoerde stappen genoteerd.

## Waarschuwingen

> [!WAARSCHUWING] Is er een vermoeden van een defecte schijf (bijvoorbeeld `HealthStatus` niet `Healthy` of een niet-opstartende pc), maak dan eerst een back-up van de gegevens voordat je herstelacties uitvoert.

> [!WAARSCHUWING] Dumpbestanden bevatten geheugeninhoud en mogelijk wachtwoorden en persoonsgegevens. Deel ze alleen via een goedgekeurd kanaal.
