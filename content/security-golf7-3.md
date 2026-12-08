---
id: security-http-beveiligingsheaders-hsts-csp-xframe
title: HTTP-beveiligingsheaders instellen (HSTS, CSP en X-Frame-Options)
category: security
subcategory: Hardening
description: Bescherm webapplicaties en bezoekers tegen protocol-downgrades, clickjacking en scriptinjectie door HTTP-beveiligingsheaders juist te configureren.
kind: procedure
platform: Linux / Windows
difficulty: gemiddeld
tech: [Security, Hardening, HTTP, Linux, Windows]
tags: [http headers, hsts, csp, content-security-policy, x-frame-options, x-content-type-options, referrer-policy, clickjacking, xss, mime sniffing, webserver hardening, tls]
wp: [P2-K2-W1, P2-K2-W2]
related: [owasp-top-10-basis-beheer, security-ssh-bastion-proxyjump-agent-forwarding-risico, security-lateral-movement-beperken-werkstation-firewall]
status: practice
errorcodes: []
source: OWASP en Microsoft/OpenSSH beveiligingsrichtlijnen | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een webserver verstuurt bij elk HTTP-antwoord responseheaders mee die de browser vertellen hoe streng de pagina moet worden behandeld. Door beveiligingsheaders zoals HSTS, CSP en `X-Frame-Options` in te stellen, verklein je als beheerder het risico op onversleutelde verbindingen, clickjacking en Cross-Site Scripting (XSS) zonder de broncode van de applicatie te hoeven herschrijven.

## Overzicht van belangrijke beveiligingsheaders

| Header | Aanbevolen basiswaarde | Beschermt tegen |
| :--- | :--- | :--- |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | HTTPS-downgrade en cookie-diefstal via onversleutelde HTTP |
| `Content-Security-Policy` | `default-src 'self'; frame-ancestors 'none'` | XSS, ongewenste externe scripts en inbedden in iframes |
| `X-Frame-Options` | `DENY` of `SAMEORIGIN` | Clickjacking in oudere browsers die `frame-ancestors` niet lezen |
| `X-Content-Type-Options` | `nosniff` | MIME-sniffing waarbij een browser tekst of afbeeldingen als script uitvoert |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Lekken van gevoelige URL-paden naar externe websites |

## Werking van HSTS en CSP in het kort

- **HSTS (HTTP Strict Transport Security)** instrueert de browser om het domein gedurende `max-age` seconden uitsluitend via HTTPS te benaderen. Zet deze header alleen op een HTTPS-listener en bouw `max-age` stapsgewijs op (bijvoorbeeld eerst `300`, daarna `31536000`).
- **CSP (Content Security Policy)** bepaalt per brontype (`script-src`, `style-src`, `img-src`, `frame-ancestors`) welke domeinen zijn toegestaan. Begin altijd met `Content-Security-Policy-Report-Only` zodat legitieme onderdelen niet direct breken.

## Headers configureren en inspecteren

Op een Nginx-reverse proxy voeg je de headers toe binnen het HTTPS-`server`-blok. Het trefwoord `always` zorgt ervoor dat de headers ook bij foutcodes zoals `403` of `404` worden meegestuurd.

```ini change
# Fragment voor /etc/nginx/conf.d/intranet.conf (binnen server-blok op poort 443)
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
add_header Content-Security-Policy "default-src 'self'; object-src 'none'; frame-ancestors 'none'" always;
add_header X-Frame-Options "DENY" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
```

Controleer op Linux eerst de Nginx-syntaxis voordat je herlaadt, en inspecteer daarna de verzonden headers met `curl`:

```bash safe
sudo nginx -t
curl -sI https://intranet.voorbeeld.intern | grep -iE 'strict-transport|content-security|x-frame|x-content-type|referrer-policy'
```

Op Windows kun je vanaf een beheerwerkstation dezelfde headers uitlezen met PowerShell:

```powershell safe
(Invoke-WebRequest -Uri "https://intranet.voorbeeld.intern" -Method Head -UseBasicParsing).Headers
```

## Voorbeeld

```text output
HTTP/2 200
strict-transport-security: max-age=31536000; includeSubDomains
content-security-policy: default-src 'self'; object-src 'none'; frame-ancestors 'none'
x-frame-options: DENY
x-content-type-options: nosniff
referrer-policy: strict-origin-when-cross-origin
```

## Veelvoorkomende fouten

- **`includeSubDomains` te vroeg aanzetten**: als een enkel oud subdomein nog geen geldig TLS-certificaat heeft, blokkeert de browser dat subdomein volledig voor gebruikers die de HSTS-header hebben ontvangen.
- **`always` vergeten in Nginx**: zonder `always` stuurt Nginx de headers alleen bij `200`, `201`, `204`, `206`, `301`, `302`, `303`, `304`, `307` en `308`, waardoor foutpagina's onbeschermd blijven.
- **CSP direct afdwingen zonder testfase**: inline scripts of externe lettertypen worden direct geblokkeerd. Gebruik eerst `Content-Security-Policy-Report-Only` en controleer de browserconsole op meldingen.
- **Dubbele `add_header`-blokken in Nginx**: een `add_header`-regel in een `location`-blok overschrijft alle `add_header`-regels uit het bovenliggende `server`-blok.

## Controle achteraf

- Open de website in een browser en controleer in de ontwikkelaarstools (tabblad Netwerk en Console) of alle headers aanwezig zijn en er geen onbedoelde CSP-blokkades optreden.
- Verifieer met `curl -sI` dat zowel `200 OK`-pagina's als een `404`-foutpagina de beveiligingsheaders meesturen.
- Controleer dat een HTTP-verzoek op poort 80 direct doorverwijst (`301`) naar HTTPS voordat HSTS wordt verstuurd.

---
id: security-ssh-bastion-proxyjump-agent-forwarding-risico
title: SSH-bastionhost met ProxyJump en het risico van Agent Forwarding
category: security
subcategory: Linux-security
description: Verbind veilig via een SSH-bastionhost met ProxyJump en voorkom sleutelmisbruik door SSH Agent Forwarding uit te schakelen.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Security, Hardening, Linux, OpenSSH]
tags: [ssh, bastion, jump host, proxyjump, agent forwarding, forwardagent, openssh, ssh config, prive-sleutel, lateral movement, linux hardening, authenticatie]
wp: [P2-K2-W1, P2-K2-W2, B1-K2-W2]
related: [ssh-hardening, security-lateral-movement-beperken-werkstation-firewall, security-http-beveiligingsheaders-hsts-csp-xframe]
status: practice
errorcodes: []
source: OWASP en Microsoft/OpenSSH beveiligingsrichtlijnen | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In gesegmenteerde netwerken zijn interne Linux-servers niet rechtstreeks bereikbaar, maar uitsluitend via een bastionhost (jump host). Met `ProxyJump` maak je een versleutelde ketenverbinding vanaf je beheerwerkstation zonder privésleutels of een doorgestuurde SSH-agent op de bastionhost bloot te stellen.

## Waarom ProxyJump veiliger is dan Agent Forwarding

Bij `ForwardAgent yes` maakt de SSH-server op de bastionhost een Unix-socket aan die terugverwijst naar jouw lokale `ssh-agent`. Zolang je sessie openstaat, kan een gebruiker met `root`-rechten (of een gecompromitteerd proces) op de bastionhost die socket aanspreken om namens jou in te loggen op andere servers waar jouw publieke sleutel is geautoriseerd.

Bij `ProxyJump` (`ssh -J`) opent de bastionhost alleen een versleutelde TCP-doorvoer naar de doelserver. De daadwerkelijke SSH-handshake en sleutelauthenticatie vinden rechtstreeks plaats tussen jouw lokale werkstation en de doelserver; de bastionhost kan het verkeer niet meelezen en heeft geen toegang tot je agent-socket.

| Eigenschap | `ProxyJump` (`-J`) | `ForwardAgent yes` (`-A`) |
| :--- | :--- | :--- |
| Locatie van authenticatie | Lokaal op het beheerwerkstation | Doorschakeling via socket op bastionhost |
| Risico bij gecompromitteerde bastion | Bastion ziet versleutelde tunnel, geen sleutels | `root` op bastion kan agent-socket misbruiken |
| Privésleutels op bastion nodig | Nee | Nee, maar agent is tijdelijk bruikbaar vanaf bastion |
| Aanbevolen gebruik | Standaard voor alle bastion-verbindingen | Vermijden; alleen bij strikt geïsoleerde uitzondering |

## Client- en bastionconfiguratie

Configureer `ProxyJump` en expliciet `ForwardAgent no` in `~/.ssh/config` op het beheerwerkstation:

```ini change
# ~/.ssh/config op het beheerwerkstation
Host *
    ForwardAgent no
    IdentitiesOnly yes

Host bastion
    HostName 198.51.100.10
    User beheerder
    IdentityFile ~/.ssh/id_ed25519_beheer

Host app01.intern
    HostName 10.20.30.15
    User beheerder
    ProxyJump bastion
    IdentityFile ~/.ssh/id_ed25519_intern
```

Hardening-instellingen op de bastionhost zelf in `/etc/ssh/sshd_config` (of een drop-in in `/etc/ssh/sshd_config.d/99-bastion.conf`) zorgen ervoor dat agent forwarding ook serverzijde wordt geweigerd:

```ini change
# /etc/ssh/sshd_config.d/99-bastion.conf
AllowAgentForwarding no
X11Forwarding no
PermitRootLogin no
PasswordAuthentication no
AllowTcpForwarding local
```

Controleer de effectieve client- en serverinstellingen zonder een sessie te forceren:

```bash safe
ssh -G app01.intern | grep -E '^(hostname|proxyjump|forwardagent|identitiesonly) '
sudo sshd -T | grep -E '^(allowagentforwarding|allowtcpforwarding|x11forwarding|permitrootlogin) '
```

## Voorbeeld

```text output
hostname 10.20.30.15
proxyjump bastion
forwardagent no
identitiesonly yes

allowagentforwarding no
allowtcpforwarding local
x11forwarding no
permitrootlogin no
```

## Veelvoorkomende fouten

- **`AllowTcpForwarding no` instellen op de bastionhost**: `ProxyJump` vereist TCP-forwarding op de bastionhost. Kies `AllowTcpForwarding local` (of `yes` binnen een `Match Group`-blok voor beheerders) in plaats van `no`, anders mislukt elke sprongverbinding met `channel 0: open failed: administratively prohibited`.
- **Privésleutels kopiëren naar de bastionhost**: leg nooit `id_ed25519`-bestanden op een jump host; daarmee vervalt het hele voordeel van `ProxyJump`.
- **Vergeten dat `ForwardAgent yes` in een bovenliggend `Host`-blok staat**: OpenSSH past de eerste overeenkomende waarde toe. Plaats specifieke uitzonderingen boven `Host *` en verifieer het resultaat altijd met `ssh -G`.

## Controle achteraf

- Test de verbinding met `ssh app01.intern` en controleer op de doelserver met `echo "$SSH_AUTH_SOCK"` dat de variabele leeg is.
- Controleer op de bastionhost in `/var/log/auth.log` of via `journalctl -u ssh` dat de sprongverbinding correct wordt gelogd op gebruikersnaam en bron-IP.
- Bevestig met `sshd -T` op de bastionhost dat `allowagentforwarding no` actief is na het herladen van de SSH-service.

---
id: security-kerberos-golden-silver-ticket-begrip-detectie
title: Kerberos Golden Ticket en Silver Ticket begrijpen en detecteren
category: security
subcategory: Active Directory-security
description: Begrijp hoe vervalste Kerberos-tickets werken op conceptueel niveau en hoe je ze in Active Directory voorkomt en detecteert via auditlogs.
kind: concept
platform: Windows
difficulty: gevorderd
tech: [Security, Active Directory, Kerberos, Windows]
tags: [kerberos, golden ticket, silver ticket, krbtgt, tgt, tgs, active directory, event id 4769, event id 4624, detectie, tiering, domeinbeveiliging]
wp: [P2-K2-W2, B1-K2-W2]
related: [ad-tiering-model-admin-hardening, ad-kerberoasting-asrep-delegation-hardening, security-lateral-movement-beperken-werkstation-firewall]
status: practice
errorcodes: []
source: OWASP en Microsoft/OpenSSH beveiligingsrichtlijnen | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Kerberos is het standaard authenticatieprotocol in Active Directory. Wanneer een aanvaller toegang krijgt tot de wachtwoordhash van het `krbtgt`-account of van een serviceaccount, kunnen vervalste tickets worden aangemaakt. Als systeembeheerder moet je het verschil tussen een Golden Ticket en een Silver Ticket begrijpen om de juiste preventieve maatregelen te treffen en afwijkingen in Windows-logboeken te herkennen.

## Kerberos-basis en het verschil tussen Golden en Silver Ticket

In een normale Kerberos-aanmelding geeft het Key Distribution Center (KDC op een Domain Controller) eerst een **TGT** (Ticket Granting Ticket) uit, versleuteld met de sleutel van het `krbtgt`-account. Met dat TGT vraagt de client daarna een **TGS** (Service Ticket) aan voor een specifieke dienst, versleuteld met de sleutel van dat serviceaccount.

| Kenmerk | Golden Ticket | Silver Ticket |
| :--- | :--- | :--- |
| Vervalst tickettype | TGT (Ticket Granting Ticket) | TGS (Service Ticket) |
| Gecompromitteerde sleutel | `krbtgt`-account van het domein | Specifiek service- of computeraccount |
| Reikwijdte | Vrijwel elke dienst in het gehele domein | Alleen de dienst van het getroffen account |
| Contact met Domain Controller | Ja, bij aanvraag van TGS-tickets (Event 4769) | Nee, wordt direct aan de doelserver aangeboden |
| Primaire herstelmaatregel | Wachtwoord van `krbtgt` tweemaal roteren | Wachtwoord van serviceaccount direct wijzigen |

## Preventie en detectiesignalen

Omdat een Golden Ticket pas mogelijk is na volledige compromittering van een Domain Controller (Tier 0), staat preventie centraal:
- **AD-tiering en Protected Users**: plaats beheerders in de groep `Protected Users` zodat geen zwakke RC4-sleutels of herbruikbare inloggegevens op werkstations worden opgeslagen.
- **gMSA en AES-versleuteling**: gebruik Group Managed Service Accounts (automatische complexe wachtwoorden) en schakel verouderde RC4 (`0x17`) waar mogelijk uit ten gunste van AES256 (`0x12`).
- **Periodieke `krbtgt`-rotatie**: roteer het `krbtgt`-wachtwoord periodiek (en direct bij een incident) altijd **tweemaal** met minstens 10 uur ertussen, omdat Kerberos de huidige en vorige sleutel bewaart.

Belangrijke detectiesignalen in het Windows Security-logboek zijn:
- **Event ID 4769 (Kerberos Service Ticket Operations)** zonder voorafgaand **Event ID 4768 (TGT)** of met afwijkende versleuteling (`Ticket Encryption Type: 0x17` in een AES-omgeving).
- **Event ID 4624 / 4672** op een doelserver met een opvallend lange ticketlevensduur of een niet-bestaande gebruikersnaam (Silver Ticket zonder PAC-validatie door de DC).

## Defensieve controle met PowerShell

Controleer op een Domain Controller de leeftijd van het `krbtgt`-wachtwoord, het lidmaatschap van `Protected Users` en recente TGS-aanvragen die nog RC4 (`0x17`) gebruiken:

```powershell safe
Get-ADUser -Identity krbtgt -Properties PasswordLastSet, msDS-KeyVersionNumber |
    Select-Object SamAccountName, PasswordLastSet, msDS-KeyVersionNumber

Get-ADGroupMember -Identity "Protected Users" | Select-Object SamAccountName, ObjectClass

Get-WinEvent -FilterHashtable @{ LogName = 'Security'; Id = 4769; StartTime = (Get-Date).AddHours(-24) } -MaxEvents 20 |
    Where-Object { $_.Message -match '0x17' } |
    Select-Object TimeCreated, Id, @{Name='Target';Expression={$_.Properties[0].Value}}, @{Name='Service';Expression={$_.Properties[2].Value}}
```

## Voorbeeld

```text output
SamAccountName PasswordLastSet     msDS-KeyVersionNumber
-------------- ---------------     ---------------------
krbtgt         12-03-2026 09:14:22                     6

TimeCreated         Id Target       Service
-----------         -- ------       -------
06-12-2026 14:02:11 4769 svc_legacy cifs/filesrv01.bedrijf.intern
```

## Veelvoorkomende fouten

- **Het `krbtgt`-wachtwoord slechts eenmaal wijzigen**: Kerberos accepteert zowel sleutelversie N als N-1. Na een enkele reset blijven eerder gemaakte Golden Tickets geldig totdat de tweede reset is uitgevoerd.
- **Te snel achter elkaar tweemaal resetten**: wacht minimaal 10 uur (de standaard TGT-levensduur) tussen de eerste en tweede reset, anders worden lopende legitieme sessies in het hele domein abrupt verbroken.
- **Alleen op de Domain Controller loggen**: een Silver Ticket communiceert niet met het KDC. Schakel daarom ook aanmeld- en servicelogging (`Audit Kerberos Authentication Service` en `Audit Logon`) in op lidservers en stuur logs door naar een centrale SIEM.

## Controle achteraf

- Controleer dat `Audit Kerberos Service Ticket Operations` en `Audit Kerberos Authentication Service` via GPO op Success en Failure staan op alle Domain Controllers.
- Bevestig dat `PasswordLastSet` van `krbtgt` binnen het organisatiebeleid valt (bijvoorbeeld maximaal 180 dagen oud).
- Verifieer dat domeinbeheerders lid zijn van `Protected Users` en uitsluitend via Tier-0-beheerwerkstations aanmelden.

---
id: security-lateral-movement-beperken-werkstation-firewall
title: Lateral movement beperken met de werkstation-firewall
category: security
subcategory: Hardening
description: Beperk zijwaartse verplaatsing door oost-westverkeer op beheer- en deelfunctiepoorten tussen Windows-werkstations via de hostfirewall te blokkeren.
kind: procedure
platform: Windows
difficulty: gemiddeld
tech: [Security, Hardening, Windows, Firewall]
tags: [lateral movement, windows firewall, werkstation, smb, rdp, winrm, oost-west verkeer, netwerksegmentatie, gpo, hardening, poort 445, endpoint security]
wp: [P2-K2-W1, P2-K2-W2]
related: [windows-firewall-regels, ad-tiering-model-admin-hardening, security-kerberos-golden-silver-ticket-begrip-detectie, security-usb-badusb-fysieke-poortbeveiliging]
status: practice
errorcodes: []
source: OWASP en Microsoft/OpenSSH beveiligingsrichtlijnen | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een werkstation geïnfecteerd raakt met malware of ransomware, probeert deze vaak via interne beheerprotocollen door te dringen tot andere werkstations in hetzelfde subnet (**lateral movement**). Een gewoon werkstation hoeft geen inkomende SMB-, RDP- of WinRM-verbindingen van andere werkstations te accepteren. Door de Windows Defender Firewall centraal via GPO te verscherpen, beperk je een incident tot een enkel systeem.

## Kwetsbare inkomende poorten op werkstations

| Protocol | Poort | Nodig vanaf ander werkstation? | Aanbevolen firewallbeleid |
| :--- | :--- | :--- | :--- |
| SMB (File & Printer Sharing) | TCP 445 | Nee | Inkomend blokkeren vanaf werkstationsubnet |
| RDP (Remote Desktop) | TCP 3389 | Nee | Inkomend alleen toestaan vanaf beheer-VLAN |
| WinRM (PowerShell Remoting) | TCP 5985 / 5986 | Nee | Inkomend alleen toestaan vanaf beheerservers |
| RPC / WMI | TCP 135 | Nee | Inkomend beperken tot beheer- en monitoringservers |

## Bestaande regels inventariseren en aanscherpen

Controleer eerst welke inkomende regels momenteel actief zijn op een referentiewerkstation voor het Domain-profiel:

```powershell safe
Get-NetFirewallRule -Direction Inbound -Enabled True -Action Allow |
    Get-NetFirewallPortFilter |
    Where-Object { $_.LocalPort -in @('135','445','3389','5985','5986') } |
    Select-Object InstanceID, Protocol, LocalPort
```

Voor een snelle test op een proefwerkstation kun je inkomend SMB- en RDP-verkeer vanuit het werkstationsubnet (`10.10.20.0/24`) expliciet blokkeren terwijl beheer vanaf het management-VLAN (`10.10.99.0/24`) toegestaan blijft. Rol het uiteindelijke beleid altijd uit via Group Policy (`Computer Configuration -> Policies -> Windows Settings -> Security Settings -> Windows Defender Firewall with Advanced Security`) of Microsoft Intune.

```powershell change
New-NetFirewallRule -DisplayName "Blokkeer inkomend SMB van werkstations" `
    -Direction Inbound -Profile Domain -Protocol TCP -LocalPort 445 `
    -RemoteAddress 10.10.20.0/24 -Action Block

New-NetFirewallRule -DisplayName "Sta RDP alleen toe vanaf beheer-VLAN" `
    -Direction Inbound -Profile Domain -Protocol TCP -LocalPort 3389 `
    -RemoteAddress 10.10.99.0/24 -Action Allow
```

Controleer daarna vanaf een tweede werkstation in hetzelfde subnet of poort 445 inderdaad wordt geblokkeerd:

```powershell safe
Test-NetConnection -ComputerName pc-kantoor02.bedrijf.intern -Port 445
```

## Voorbeeld

```text output
WARNING: TCP connect to (10.10.20.42 : 445) failed

ComputerName           : pc-kantoor02.bedrijf.intern
RemoteAddress          : 10.10.20.42
RemotePort             : 445
InterfaceAlias         : Ethernet0
SourceAddress          : 10.10.20.18
TcpTestSucceeded       : False
```

## Veelvoorkomende fouten

- **Lokaal samenvoegen van regels niet uitschakelen**: als in de GPO `Apply local firewall rules` op `Yes` blijft staan, kunnen lokale uitzonderingen of oude installaties alsnog poorten openzetten. Zet samenvoegen in productie-GPO's bewust op `No` nadat alle legitieme regels zijn vastgelegd.
- **Alleen het Private-profiel aanpassen**: domeincomputers gebruiken het `Domain`-profiel zodra ze de Domain Controller bereiken. Pas het beleid toe op alle relevante profielen (`Domain`, `Private`, `Public`).
- **Beheer- en patchservers vergeten**: als een monitoring-, antivirus- of beheerserver WMI of WinRM gebruikt, moet het vaste IP-adres of beheer-VLAN vooraf in de uitzonderingsregel staan.
- **Uitgaand verkeer naar file-servers blokkeren**: blokkeer op werkstations *inkomende* SMB (445) vanaf het werkstationsubnet; laat uitgaand SMB naar goedgekeurde file-servers en Domain Controllers (SYSVOL/NETLOGON) intact.

## Controle achteraf

- Test vanaf een ander werkstation met `Test-NetConnection` op poort `445`, `3389` en `5985` dat verbindingen falen (`TcpTestSucceeded : False`).
- Test vanaf het beheer-VLAN dat geautoriseerd beheer en remote hulp blijven werken.
- Schakel logging van geweigerde pakketten in (`LogDroppedPackets`) en controleer in `%SystemRoot%\System32\LogFiles\Firewall\pfirewall.log` dat geblokkeerde pogingen zichtbaar zijn.

---
id: security-usb-badusb-fysieke-poortbeveiliging
title: USB-beveiliging, BadUSB en fysieke poortbeveiliging
category: security
subcategory: Hardening
description: Bescherm werkstations en servers tegen kwaadaardige USB-opslag, BadUSB-toetsenbordemulatie en ongeautoriseerde fysieke toegang tot poorten.
kind: procedure
platform: Windows / Linux
difficulty: gemiddeld
tech: [Security, Hardening, Windows, Linux, USB]
tags: [usb beveiliging, badusb, hid, usbguard, gpo, removable storage, fysieke beveiliging, poortbeveiliging, device control, uefi, endpoint hardening, dma]
wp: [P2-K2-W1, P2-K2-W2]
related: [security-lateral-movement-beperken-werkstation-firewall, windows-firewall-regels, security-ssh-bastion-proxyjump-agent-forwarding-risico]
status: practice
errorcodes: []
source: OWASP en Microsoft/OpenSSH beveiligingsrichtlijnen | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een vrij toegankelijke USB- of Thunderbolt-poort vormt een direct risico voor datalek en malware-infectie. Bovendien is het blokkeren van alleen USB-sticks niet genoeg: een **BadUSB**-apparaat doet zich voor als een toetsenbord (HID) of netwerkadapter en kan direct commando's invoeren zodra een gebruiker is ingelogd. Met een combinatie van fysieke maatregelen, UEFI-hardening en besturingssysteembeleid beperk je dit aanvalsoppervlak.

## Dreigingen en passende tegenmaatregelen

| Dreiging | Mechanisme | Defensieve maatregel |
| :--- | :--- | :--- |
| Onbeheerde USB-opslag | Datadiefstal of malware via schijfletter | Windows GPO Removable Storage Access of Intune Device Control |
| BadUSB (HID-emulatie) | USB-apparaat meldt zich aan als toetsenbord | Device Installation Restrictions (allowlist op Hardware-ID) of Linux `usbguard` |
| Kwaadaardige USB-netwerkadapter | Verkeer omleiden via nieuw DHCP-interface | Allowlist voor USB-klassen en uitschakelen van onbekende NIC-installatie |
| Opstarten vanaf eigen medium | Besturingssysteem en schijfbeveiliging omzeilen | UEFI-wachtwoord, Secure Boot, USB-boot uit en BitLocker/LUKS |
| Direct Memory Access (DMA) | Geheugen uitlezen via Thunderbolt/USB4 | Kernel DMA Protection inschakelen en ongebruikte poorten afsluiten |

## Inventariseren en beveiligen op Windows en Linux

Op Windows kun je met PowerShell de aangesloten USB- en HID-apparaten en hun Hardware-ID's uitlezen om een allowlist op te stellen (voor GPO `Prevent installation of devices not described by other policy settings`):

```powershell safe
Get-PnpDevice -Class USB, HIDClass -Status OK |
    Select-Object Class, FriendlyName, InstanceId |
    Format-Table -AutoSize

Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\RemovableStorageDevices" -ErrorAction SilentlyContinue
```

Op Linux biedt **USBGuard** fijnmazige apparaatbeveiliging op basis van Vendor-ID, Product-ID en interfaceklasse. Genereer eerst een basisbeleid voor de huidige, vertrouwde apparaten (toetsenbord en muis) voordat je de daemon inschakelt:

```bash safe
sudo usbguard list-devices
```

In `/etc/usbguard/rules.conf` staan goedgekeurde apparaten met `allow` en worden onbekende HID- of opslagapparaten standaard geweigerd (`block`):

```ini change
# Voorbeeldregels in /etc/usbguard/rules.conf
allow id 1d6b:0002 serial "0000:00:14.0" name "xHCI Host Controller" with-interface 09:00:00
allow id 046d:c52b name "Logitech Unifying Receiver" with-interface { 03:01:01 03:01:02 }
block with-interface equals { 08:*:* }
block with-interface equals { 03:01:01 }
```

## Voorbeeld

```text output
1: allow id 1d6b:0002 serial "0000:00:14.0" name "xHCI Host Controller" with-interface 09:00:00
2: allow id 046d:c52b name "Logitech Unifying Receiver" with-interface { 03:01:01 03:01:02 }
3: block id 0781:5583 serial "4C5300011204" name "Ultra Fit" with-interface 08:06:50
```

## Veelvoorkomende fouten

- **Alleen USB-opslag blokkeren**: wanneer alleen mass-storage (`08:*:*` of Removable Storage) wordt geblokkeerd, kan een BadUSB-apparaat zich nog steeds als toetsenbord (`03:01:01`) of Ethernet-adapter aanmelden.
- **USBGuard aanzetten zonder eerst huidige invoerapparaten toe te staan**: als je de service start zonder geldige `rules.conf` (gemaakt via `usbguard generate-policy`), blokkeer je direct je eigen toetsenbord en muis.
- **UEFI- en fysieke beveiliging vergeten**: softwarebeleid beschermt pas nadat het besturingssysteem is gestart. Zonder UEFI-wachtwoord, uitgeschakelde USB-boot en fysieke poortsloten op servers of publieke pc's blijft opstarten vanaf een extern medium mogelijk.
- **Scherm niet vergrendelen bij weglopen**: een BadUSB-apparaat werkt het meest effectief op een ontgrendelde sessie; combineer poortbeveiliging altijd met automatische schermvergrendeling.

## Controle achteraf

- Sluit een niet-goedgekeurde test-USB-stick aan en controleer dat het systeem de toegang weigert en een melding vastlegt in Event Viewer (`DeviceSetupManager` / `System`) of `usbguard list-devices`.
- Controleer in de UEFI-instellingen dat opstarten vanaf USB is uitgeschakeld, Secure Boot actief is en een beheerderswachtwoord is ingesteld.
- Verifieer dat goedgekeurde randapparatuur (toetsenbord, muis, headset of smartcardlezer) zonder hinder blijft werken.
