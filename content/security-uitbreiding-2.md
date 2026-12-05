---
id: owasp-top-10-basis-beheer
title: OWASP Top 10: veelvoorkomende webkwetsbaarheden voor IT-beheer
category: security
subcategory: Applicatiebeveiliging
description: Overzicht van de OWASP Top 10 webkwetsbaarheden vanuit het perspectief van een systeem- en applicatiebeheerder, met herkenning, webserverconfiguratie, HTTP-securityheaders en beheermaatregelen.
kind: reference
platform: Platformonafhankelijk (Linux, Windows Server, webservers)
difficulty: gemiddeld
tech: [OWASP, HTTP, Nginx, Apache, IIS, Websecurity]
tags: [owasp, owasp top 10, websecurity, applicatiebeveiliging, broken access control, injection, sql injectie, xss, ssrf, security misconfiguration, security headers, csp, hsts, x-frame-options, curl, webserver hardening, kwetsbaarheden, patching]
wp: [B1-K3-W1, B1-K3-W2, P2-K2-W1]
related: [sql-injectie-voorkomen-prepared-statements, linux-webserver-apache-nginx, iis-website-installeren-beheren, linux-reverse-proxy-nginx-certbot, tls-certificaten-openssl, patchmanagement-procedure]
rights: Beheerrechten op de webserver (root/sudo of Administrator) voor configuratiewijzigingen
status: general
errorcodes: [HTTP 403, HTTP 404, HTTP 500]
source: OWASP Top Ten | https://owasp.org/www-project-top-ten/ | official | niet live gecontroleerd (2026-12)
source: MDN Web Docs - HTTP Headers | https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers | official | niet live gecontroleerd (2026-12)
---
## Doel

De **OWASP Top 10** is de bekendste internationale lijst met de meest kritieke beveiligingsrisico's voor webapplicaties. Hoewel ontwikkelaars verantwoordelijk zijn voor veilige broncode, kan een systeem- of applicatiebeheerder een groot deel van deze risico's direct verkleinen of juist onbedoeld veroorzaken via serverconfiguratie, TLS-instellingen, patchbeheer, bestandsrechten en logging.

## Wanneer gebruik je dit?

- Bij het inrichten of overnemen van een webapplicatie (Nginx, Apache, IIS of reverse proxy).
- Bij het beoordelen van een pentest- of kwetsbaarheidsrapport waarin OWASP-categorieën worden genoemd.
- Bij het opstellen van een hardening- en opleverchecklist voor nieuwe webservers.

## Overzicht OWASP Top 10 (editie 2021) en beheermaatregelen

| Code | Categorie | Wat gaat er mis? | Wat doe jij als beheerder? |
| --- | --- | --- | --- |
| **A01** | Broken Access Control | Gebruikers komen bij andermans gegevens of beheerpagina's door ontbrekende autorisatie | Beperk toegang tot `/admin`-paden op IP/VPN, controleer bestands- en maprechten, schakel directory listing uit |
| **A02** | Cryptographic Failures | Gevoelige data wordt onversleuteld verstuurd of zwak opgeslagen (bijv. HTTP zonder TLS, oude TLS 1.0/1.1) | Forceer HTTPS met TLS 1.2/1.3, schakel HSTS in, beveilig private keys en schijf-/back-upversleuteling |
| **A03** | Injection | Ongefilterde invoer wordt uitgevoerd als SQL-, OS-commando of client-side code (XSS) | Gebruik database-accounts met minimale rechten (geen `root`/`sa`), plaats een reverse proxy/WAF waar passend, schakel veilige headers (CSP) in |
| **A04** | Insecure Design | Ontbrekende beveiligingskeuzes in het ontwerp (bijv. geen rate limiting of ontbrekende scheiding van omgevingen) | Pas rate limiting toe op reverse proxy, scheid OTAP-omgevingen strikt, adviseer bij ontwerpkeuzes |
| **A05** | Security Misconfiguration | Standaardwachtwoorden, debugmodus aan, overbodige modules, openstaande foutmeldingen of ontbrekende headers | Harden webserver, verberg versie-informatie (`server_tokens off`), verwijder voorbeeldsites en standaardaccounts, stel securityheaders in |
| **A06** | Vulnerable and Outdated Components | Verouderde OS-pakketten, webservers, PHP/Node/.NET-runtimes, plugins of CMS-thema's | Voer structureel patchmanagement uit, inventariseer versies en verwijder ongebruikte modules en plugins |
| **A07** | Identification and Authentication Failures | Zwakke wachtwoorden, brute-force zonder blokkade, onveilige sessiecookies | Forceer MFA voor beheerportalen, stel brute-force-beveiliging (Fail2ban/lockout) en veilige cookievlaggen (`Secure`, `HttpOnly`, `SameSite`) in |
| **A08** | Software and Data Integrity Failures | Updates of scripts uit onbetrouwbare bron zonder controle, of onbeveiligde CI/CD-pijplijnen | Gebruik ondertekende pakketten uit officiële repositories, verifieer checksums en beperk schrijfrechten op webroots |
| **A09** | Security Logging and Monitoring Failures | Aanvallen en mislukte aanmeldingen worden niet gelogd of niemand kijkt naar de logs | Stuur access- en errorlogs naar een centrale logserver/SIEM, stel tijdssynchronisatie (NTP) in en monitor op pieken in 401/403/500-fouten |
| **A10** | Server-Side Request Forgery (SSRF) | De server wordt misbruikt om interne URL's of cloud-metadata-endpoints op te vragen | Beperk uitgaand netwerkverkeer vanaf webservers (egress filtering) en scheid webservers van interne beheernetwerken |

> [!VERIFIEER] OWASP publiceert periodiek een herziene uitgave van de Top 10 (na editie 2021 volgt een 2025-herziening). Controleer voor formele audits of rapportages altijd de meest recente nummering en categorienamen op `owasp.org`.

## Directe quick wins voor systeem- en applicatiebeheer

Als beheerder heb je vooral veel invloed op **A02**, **A05**, **A06**, **A09** en **A10**:

1. **Verberg serverversies**: voorkom dat HTTP-headers precies verklappen welke Nginx-, Apache- of PHP-versie draait.
2. **Stel HTTP-securityheaders in**: bescherm bezoekers tegen clickjacking, MIME-sniffing, downgrade-aanvallen en ongewenste scripts.
3. **Draai met minimale rechten**: laat de webserver en databaseverbinding nooit onder `root`, `SYSTEM` of `sa` draaien; de webserver hoeft meestal geen schrijfrechten op de applicatiecode te hebben.
4. **Filter uitgaand verkeer (egress)**: een webserver hoeft normaal geen willekeurige interne poorten of externe adressen te bereiken; blokkeer dat op de firewall om SSRF en data-exfiltratie te beperken.
5. **Schakel debugmodus uit in productie**: stacktraces tonen bestandspaden, SQL-structuren en interne versienummers.

## Commando's en voorbeeldconfiguratie

HTTP-responseheaders en zichtbare serverinformatie opvragen vanaf Linux (alleen lezen):

```bash safe
curl -I -sS https://app.contoso.local
```

Dezelfde controle uitvoeren in PowerShell op Windows (alleen lezen):

```powershell safe
(Invoke-WebRequest -Uri "https://app.contoso.local" -Method Head -UseBasicParsing).Headers
```

Controleren of er openstaande beveiligingsupdates zijn voor webserver- en runtimepakketten op Ubuntu/Debian (alleen lezen):

```bash safe
apt list --upgradable
```

Voorbeeld van veelgebruikte beveiligingsinstellingen en HTTP-securityheaders in een Nginx-serverblok (`/etc/nginx/sites-available/app.conf`). Pas de `Content-Security-Policy` altijd aan op wat de applicatie echt nodig heeft:

```text change admin
server {
    listen 443 ssl http2;
    server_name app.contoso.local;

    # Verberg exacte Nginx-versie in headers en foutpagina's
    server_tokens off;

    # Forceer HTTPS in de browser (pas na testen verhogen naar langere max-age)
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Voorkom MIME-type sniffing door browsers
    add_header X-Content-Type-Options "nosniff" always;

    # Voorkom inbedden in vreemde iframes (clickjacking)
    add_header X-Frame-Options "SAMEORIGIN" always;

    # Beperk welke herkomstinformatie wordt meegestuurd
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Beperk waar bronnen (afbeeldingen, stijlen, scripts) vandaan mogen komen
    add_header Content-Security-Policy "default-src 'self'; frame-ancestors 'self';" always;

    location / {
        autoindex off;
        proxy_pass http://127.0.0.1:8080;
    }
}
```

Syntaxis controleren en Nginx zonder onderbreking herladen (wijzigt actieve configuratie):

```bash change admin
sudo nginx -t
sudo systemctl reload nginx
```

### Belangrijke HTTP-securityheaders uitgelegd

| Header | Functie | Aandachtspunt |
| --- | --- | --- |
| `Strict-Transport-Security` (HSTS) | Dwingt browsers om het domein voortaan alleen via HTTPS te benaderen | Begin met een korte `max-age` (bijv. `300`) tijdens testen; bij een kapot TLS-certificaat blokkeert HSTS toegang |
| `X-Content-Type-Options: nosniff` | Voorkomt dat browsers zelf een bestandstype raden | Veilig en vrijwel altijd zonder bijwerkingen in te schakelen |
| `X-Frame-Options` / `frame-ancestors` | Beschermt tegen clickjacking door inbedden in vreemde frames te blokkeren | Gebruik `DENY` of `SAMEORIGIN`; `Content-Security-Policy` met `frame-ancestors` is de moderne opvolger |
| `Content-Security-Policy` (CSP) | Beperkt welke externe bronnen de browser mag laden en uitvoeren | Test eerst met `Content-Security-Policy-Report-Only` zodat je geen bestaande functies breekt |
| `Referrer-Policy` | Beperkt gevoelige URL-informatie in de `Referer`-header naar externe sites | `strict-origin-when-cross-origin` is een goede balans tussen werking en privacy |

> [!TIP] Zet bij een bestaande webapplicatie een nieuwe `Content-Security-Policy` eerst in als `Content-Security-Policy-Report-Only`. Zo zie je in de browserconsole welke legitieme bronnen anders geblokkeerd zouden worden, zonder de website voor gebruikers te verstoren.

## Voorbeelduitvoer

Voorbeelduitvoer van `curl -I -sS https://app.contoso.local` **na** het toepassen van de basis-hardening (fictief domein):

```text output
HTTP/2 200
server: nginx
date: Tue, 01 Dec 2026 09:30:12 GMT
content-type: text/html; charset=utf-8
strict-transport-security: max-age=31536000; includeSubDomains
x-content-type-options: nosniff
x-frame-options: SAMEORIGIN
referrer-policy: strict-origin-when-cross-origin
content-security-policy: default-src 'self'; frame-ancestors 'self';
```

Let erop dat `server: nginx` geen versienummer meer toont (zoals `nginx/1.24.0 (Ubuntu)`) en dat alle vijf de beveiligingsheaders aanwezig zijn.

## Veelvoorkomende fouten

- **Debugmodus of gedetailleerde foutpagina's in productie laten staan.** Hiermee lekken interne bestandspaden, SQL-meldingen en soms zelfs omgevingsvariabelen.
- **Directory listing (`autoindex on` / Apache `Options +Indexes`) aan laten staan.** Bezoekers zien dan een overzicht van alle bestanden in een map, inclusief vergeten back-upbestanden zoals `config.bak`.
- **De webapplicatie verbinden met het database-beheeraccount (`root` of `sa`).** Als de applicatie kwetsbaar is voor SQL-injectie, heeft de aanvaller meteen volledige controle over alle databases.
- **Een strikte CSP of HSTS zonder test direct in productie zetten.** Een te strenge CSP breekt vaak externe lettertypen of stylesheets; een foutieve HSTS met lange `max-age` is lastig terug te draaien in clientbrowsers.
- **Vergeten dat Nginx `add_header` op `location`-niveau de headers van het `server`-blok overschrijft.** Als je in een `location`-blok een eigen `add_header` zet, vervallen de algemene securityheaders voor die locatie tenzij je ze herhaalt of via een include-bestand laadt.

## Controle achteraf

1. Controleer met `curl -I -sS https://app.contoso.local` of het versienummer verborgen is en de verwachte securityheaders terugkomen (ook op foutpagina's dankzij `always`).
2. Test of een HTTP-verzoek op poort `80` netjes doorstuurt naar HTTPS (`301`) en of een niet-bestaande pagina geen stacktrace of versie toont.
3. Controleer of directory listing uit staat op statische mappen (zoals `/assets/` of `/uploads/`).
4. Verifieer dat toegang tot eventuele beheerpaden (`/admin`, `/phpmyadmin`) is afgeschermd en dat web- en errorlogs binnenkomen in de centrale monitoring.

---
id: zero-trust-netwerksegmentatie-microsegmentatie
title: Zero Trust, netwerksegmentatie en microsegmentatie
category: security
subcategory: Netwerkbeveiliging
description: Het Zero Trust-model en netwerksegmentatie tot op workloadniveau (microsegmentatie), inclusief kernprincipes, macro- versus microsegmentatie, firewallvoorbeelden op Windows en Linux en een stappenplan.
kind: concept
platform: Platformonafhankelijk (Windows, Linux, netwerkapparatuur, cloud)
difficulty: gemiddeld
tech: [Zero Trust, VLAN, Firewall, Microsegmentatie, NAC, Conditional Access]
tags: [zero trust, zta, never trust always verify, assume breach, least privilege, netwerksegmentatie, microsegmentatie, lateral movement, oost-west verkeer, east-west, noord-zuid, perimeter, vlan, dmz, host firewall, nac, 802.1x, conditional access]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1, P2-K2-W1]
related: [cia-triad-least-privilege, entra-conditional-access-concept, firewall-zones-dmz-stateful-nat, windows-firewall-regels, linux-nftables-iptables-basis, vlan-subnetplan-vlsm]
rights: Beheerrechten op firewall, switches of server (Administrator/root) voor het instellen van regels
status: general
errorcodes: []
source: NIST SP 800-207 - Zero Trust Architecture | https://csrc.nist.gov/pubs/sp/800/207/final | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Zero Trust Guidance Center | https://learn.microsoft.com/en-us/security/zero-trust/ | official | niet live gecontroleerd (2026-12)
---
## Doel

In traditionele netwerken lag de nadruk op één harde buitengrens (de perimeterfirewall): alles daarbuiten was onbetrouwbaar, maar eenmaal binnen het bedrijfsnetwerk of via VPN kon een apparaat bijna overal bij. Zodra één werkstation via phishing besmet raakt, kan een aanvaller zich vrij zijwaarts bewegen (*lateral movement*). **Zero Trust** en **netwerksegmentatie** keren dit om: de locatie op het netwerk geeft op zichzelf geen enkel vertrouwen meer.

## De drie kernprincipes van Zero Trust

Zero Trust is geen enkel apparaat of pakket, maar een beveiligingsarchitectuur gebaseerd op drie principes:

1. **Expliciet verifiëren (*Verify explicitly*)**: elke toegangsverzoek wordt gecontroleerd op identiteit (MFA), apparaatstatus (compliant/gepatcht), locatie, tijdstip en risico — ook binnen het kantoornetwerk.
2. **Minimale rechten (*Use least privilege access*)**: gebruikers, apparaten en services krijgen alleen toegang tot de specifieke bronnen en poorten die zij nodig hebben, bij voorkeur tijdelijk (*Just-In-Time* / *Just-Enough-Access*).
3. **Uitgaan van een inbreuk (*Assume breach*)**: richt het netwerk zo in dat als een account of server wordt overgenomen, de schade beperkt blijft (*blast radius*). Dat doe je met segmentatie, end-to-end versleuteling en centrale detectie.

## Van plat netwerk naar microsegmentatie

Netwerkverkeer kent twee richtingen: **noord-zuid** (tussen het interne netwerk en internet) en **oost-west** (tussen systemen binnen het eigen netwerk of datacenter). Juist oost-west verkeer is waar ransomware zich verspreidt.

| Aanpak | Hoe werkt het? | Beperkt oost-west verkeer? | Voorbeeldtechniek | Beheercomplexiteit |
| --- | --- | --- | --- | --- |
| **Plat netwerk** | Werkstations, servers, printers en beheer in één groot subnet | Nee | Eén VLAN zonder interne filtering | Laag, maar zeer hoog risico |
| **Macrosegmentatie** | Netwerk opdelen in gescheiden zones/VLAN's met een firewall ertussen | Gedeeltelijk (tussen zones, niet binnen dezelfde zone) | VLAN's, firewallzones (DMZ, LAN, Server, Mgmt), ACL's | Gemiddeld |
| **Microsegmentatie** | Fijnmazige regels tot op individuele server, VM of applicatie (zelfs binnen hetzelfde subnet) | Ja, zeer sterk | Host-firewalls (Windows Firewall, nftables/ufw), hypervisor-firewall, SDN, mTLS | Hoog (vereist goede inventarisatie) |

### Voorbeeld van een gesegmenteerde zone-indeling

| Zone / VLAN | Voorbeeldsubnet | Wat staat erin? | Toegestaan verkeer (voorbeeld) |
| --- | --- | --- | --- |
| **Management** | `10.10.99.0/24` | Beheerwerkstations (PAW), back-upserver, monitoring | Alleen vanaf hier RDP/SSH/WinRM naar servers en netwerkbeheer |
| **Gebruikers (LAN)** | `10.10.10.0/24` | Werkstations en laptops | Alleen naar benodigde app-poorten (bijv. HTTPS 443, SMB naar fileserver), **geen** onderling werkstation-verkeer |
| **Applicatieservers** | `10.10.20.0/24` | Web- en applicatieservers (`SRV-APP01`) | Mag verbinden met databasepoort (`1433`/`5432`) in Database-zone |
| **Databases** | `10.10.30.0/24` | Databaseservers (`SRV-DB01`) | Alleen bereikbaar vanaf specifieke applicatieservers en Management; **geen** directe internettoegang |
| **DMZ** | `10.10.50.0/24` | Reverse proxy, publieke webservers | Beperkt verkeer vanaf internet; strikt gefilterde toegang naar interne app-laag |
| **IoT / Gast** | `10.10.60.0/24` | Printers, camera's, gast-wifi | Alleen internet (gast) of strikt printserver (printers); geen toegang tot servers of AD |

## Stappenplan voor invoering in de praktijk

Je hoeft niet op dag één volledige microsegmentatie te bouwen. Werk gefaseerd om storingen te voorkomen:

1. **Inventariseer verkeersstromen**: breng per kritieke server in kaart welke poorten open staan en welke bron-IP's er daadwerkelijk verbinding mee maken.
2. **Scheid beheer en kritieke infrastructuur eerst**: plaats switches, hypervisors, back-upservers en beheerinterfaces (iLO/iDRAC) in een apart Management-VLAN met MFA en toegangsbeperking.
3. **Blokkeer onnodig client-naar-client verkeer**: voorkom dat gewone werkstations via SMB (poort `445`), RDP (`3389`) of WinRM (`5985`/`5986`) met elkaar kunnen praten.
4. **Voeg host-gebaseerde microsegmentatie toe op servers**: sta op een databaseserver zoals `SRV-DB01` alleen verkeer op poort `1433` toe vanaf het exacte IP van `SRV-APP01`, zelfs als ze tijdelijk nog in hetzelfde server-VLAN staan.
5. **Koppel netwerk aan identiteit en apparaatstatus**: gebruik 802.1X/NAC op switchpoorten en wifi, en Conditional Access op cloudapplicaties.

## Praktische commando's (verkeer in kaart brengen en host-microsegmentatie)

Op Windows Server actieve inkomende verbindingen en luisterende poorten in kaart brengen voordat je regels aanscherpt (alleen lezen):

```powershell safe admin
Get-NetTCPConnection -State Listen, Established |
    Select-Object LocalAddress, LocalPort, RemoteAddress, State, OwningProcess |
    Sort-Object LocalPort |
    Format-Table -AutoSize
```

Op `SRV-DB01` een host-firewallregel aanmaken die SQL Server (TCP `1433`) uitsluitend toestaat vanaf applicatieserver `10.10.20.10`, en WinRM (`5985`) alleen vanaf het management-subnet `10.10.99.0/24` (wijzigt iets):

```powershell change admin
New-NetFirewallRule -DisplayName "Microseg - SQL alleen vanaf SRV-APP01" `
    -Direction Inbound -Protocol TCP -LocalPort 1433 `
    -RemoteAddress 10.10.20.10 -Action Allow -Profile Domain

New-NetFirewallRule -DisplayName "Microseg - WinRM alleen vanaf Management" `
    -Direction Inbound -Protocol TCP -LocalPort 5985 `
    -RemoteAddress 10.10.99.0/24 -Action Allow -Profile Domain
```

> [!WAARSCHUWING] Controleer bij het aanmaken van specifieke `Allow`-regels altijd of er geen oudere, brede regel (`Any` → poort `1433` of `3389`) nog actief is. In Windows Firewall gaat een brede `Allow`-regel namelijk gewoon mee, tenzij je die uitschakelt of beperkt.

Op een Linux-databaseserver luisterende poorten bekijken (alleen lezen):

```bash safe admin
sudo ss -tulnp
```

Op Linux met `ufw` een standaard *default deny* instellen en PostgreSQL (TCP `5432`) en SSH (TCP `22`) beperken tot specifieke bronadressen (wijzigt iets):

```bash change admin
sudo ufw default deny incoming
sudo ufw allow from 10.10.20.10 to any port 5432 proto tcp comment "PostgreSQL vanaf SRV-APP01"
sudo ufw allow from 10.10.99.0/24 to any port 22 proto tcp comment "SSH vanaf Management-VLAN"
sudo ufw status numbered
```

> [!GEVAAR] Voeg op een Linux-server altijd eerst de SSH-regel voor je eigen beheeradres toe voordat je `sudo ufw enable` uitvoert. Anders sluit je jezelf direct buiten.

### Belangrijkste parameters uitgelegd

| Parameter / optie | Betekenis |
| --- | --- |
| `Get-NetTCPConnection -State Listen, Established` | Toont zowel openstaande luisterpoorten als actieve verbindingen op Windows |
| `-RemoteAddress 10.10.20.10` | Beperkt de Windows Firewall-regel tot exact één toegestaan bron-IP of subnet |
| `-Profile Domain` | Past de regel alleen toe op het domeinprofiel (niet op `Public` of `Private`) |
| `ss -tulnp` | Toont op Linux luisterende TCP/UDP-poorten (`-t`, `-u`, `-l`), numeriek (`-n`) inclusief proces (`-p`) |
| `ufw default deny incoming` | Blokkeert al het inkomende verkeer tenzij er een expliciete `allow`-regel bestaat |

## Voorbeelduitvoer

Voorbeelduitvoer van `sudo ufw status numbered` op `srv-db01.contoso.local` na het instellen van host-microsegmentatie (fictieve IP-adressen):

```text output
Status: active

     To                         Action      From
     --                         ------      ----
[ 1] 5432/tcp                   ALLOW IN    10.10.20.10                # PostgreSQL vanaf SRV-APP01
[ 2] 22/tcp                     ALLOW IN    10.10.99.0/24              # SSH vanaf Management-VLAN
```

Verkeer op poort `5432` vanaf een werkstation in `10.10.10.45` wordt nu direct op de databaseserver geweigerd, ook al zou het ooit door een netwerkfout het server-VLAN kunnen bereiken.

## Veelvoorkomende fouten

- **Zero Trust zien als één product dat je koopt.** Het is een combinatie van identiteitsbeheer (MFA, Conditional Access), apparaatbeheer (Intune/compliance), netwerksegmentatie en monitoring.
- **Direct een `deny all`-beleid activeren zonder verkeer te meten.** Verborgen afhankelijkheden (zoals back-upagents, monitoring, DNS of licentieservers) vallen dan direct uit.
- **Alleen noord-zuid verkeer filteren.** Veel organisaties hebben een strenge internetfirewall, maar laten werkstations onderling volledig vrij over SMB en RDP communiceren.
- **Verouderde brede firewallregels laten staan.** Na het aanmaken van specifieke regels blijft een oude "Allow Any"-regel op de firewall of host vaak ongemerkt actief.
- **Beheer- en back-upnetwerken niet isoleren.** Als een gewone pc de webinterface van een switch, hypervisor of back-upserver kan pingen, ontbreekt de belangrijkste scheidingslaag.

## Controle achteraf

1. Test vanaf een **toegestane** bron (`10.10.20.10`) met `Test-NetConnection -ComputerName 10.10.30.10 -Port 1433` (Windows) of `nc -zv 10.10.30.10 5432` (Linux) of de applicatieverbinding werkt.
2. Test vanaf een **niet-toegestane** bron (bijv. een werkstation in `10.10.10.0/24`) of dezelfde poort daadwerkelijk wordt geblokkeerd (time-out of geweigerd).
3. Controleer de firewalllogs (op zowel netwerkfirewall als host-firewall) om te zien of geblokkeerde pogingen zichtbaar worden gelogd.
4. Werk het netwerkdiagram en de matrix met toegestane verkeersstromen bij in de beheerdocumentatie.

---
id: emailbeveiliging-spf-dkim-dmarc
title: E-mailbeveiliging: SPF, DKIM en DMARC configureren en controleren
category: security
subcategory: E-mailbeveiliging
description: E-mailspoofing en phishing tegengaan met DNS-authenticatie via SPF, DKIM en DMARC, inclusief recordopbouw, alignment, gefaseerde uitrol en controlecommando's met dig en Resolve-DnsName.
kind: procedure
platform: Platformonafhankelijk (DNS, Microsoft 365/Exchange Online, Linux, Windows)
difficulty: gemiddeld
tech: [DNS, SMTP, SPF, DKIM, DMARC, Exchange Online]
tags: [emailbeveiliging, e-mailbeveiliging, spf, dkim, dmarc, spoofing, phishing, dns, txt record, cname, smtp, alignment, p=none, p=quarantine, p=reject, rua, ruf, dig, nslookup, resolve-dnsname, selector, mailheader, authentication-results]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [dns-recordtypen-uitleg, nslookup-dig, phishingincident-procedure, exchange-online-mailbox-beheer, email-outlook-problemen-diagnosepad]
rights: Beheerrechten op de externe DNS-zone en mailomgeving voor het aanmaken of wijzigen van records
status: official
errorcodes: [550 5.7.26, 550 5.7.1, permerror, temperror, softfail, fail]
source: RFC 7208 - Sender Policy Framework (SPF) | https://datatracker.ietf.org/doc/html/rfc7208 | official | niet live gecontroleerd (2026-12)
source: RFC 6376 - DomainKeys Identified Mail (DKIM) | https://datatracker.ietf.org/doc/html/rfc6376 | official | niet live gecontroleerd (2026-12)
source: RFC 7489 - DMARC | https://datatracker.ietf.org/doc/html/rfc7489 | official | niet live gecontroleerd (2026-12)
---
## Doel

Het standaard e-mailprotocol (SMTP) controleert van zichzelf niet of de afzender in het `From:`-veld echt mag mailen namens dat domein. Zonder aanvullende maatregelen kunnen aanvallers eenvoudig phishingmails versturen die lijken te komen van `directie@contoso.example` (*spoofing*). Met de combinatie van **SPF**, **DKIM** en **DMARC** in DNS laat je ontvangende mailservers verifiëren welke e-mail echt van jouw organisatie komt en wat zij moeten doen met vervalste berichten.

## Hoe SPF, DKIM en DMARC samenwerken

| Standaard | Wat doet het? | DNS-record | Sterkte / beperking |
| --- | --- | --- | --- |
| **SPF** | Lijst met IP-adressen en maildiensten die namens jouw domein mogen verzenden | `TXT` op het hoofddomein (`contoso.example`) | Controleert de `Envelope From` (`Return-Path`), niet het zichtbare `From:`-veld; breekt vaak bij automatisch doorsturen (*forwarding*) |
| **DKIM** | Voegt een cryptografische handtekening toe aan elke uitgaande mail; ontvanger controleert die met de publieke sleutel in DNS | `TXT` of `CNAME` op `selector._domainkey.contoso.example` | Blijft meestal heel bij forwarding en bewijst dat inhoud/headers niet zijn gewijzigd; zegt op zichzelf niet wat er bij falen moet gebeuren |
| **DMARC** | Koppelt SPF en DKIM aan het zichtbare `From:`-domein (*alignment*), bepaalt het beleid bij falen en vraagt rapportages op | `TXT` op `_dmarc.contoso.example` | Vereist dat minstens één van SPF of DKIM zowel slaagt (**pass**) als overeenkomt met het `From:`-domein (**aligned**) |

## Opbouw van de DNS-records

### 1. SPF (Sender Policy Framework)

Een SPF-record begint met `v=spf1`, noemt toegestane verzenders (`ip4:`, `ip6:`, `include:`, `mx`) en eindigt met een afhandeling voor alle overige verzenders:

- `-all` (**hardfail**): andere servers zijn niet toegestaan (voorkeur zodra alle bronnen bekend zijn).
- `~all` (**softfail**): andere servers zijn verdacht, maar worden niet direct op basis van SPF alleen geweigerd (handig tijdens uitrol of in combinatie met streng DMARC).
- `?all` (**neutral**) of `+all` (**pass voor iedereen**): gebruik `+all` **nooit**, omdat je daarmee elke server op internet toestemming geeft.

> [!LET OP] SPF staat maximaal **10 DNS-lookups** toe (alle `include:`, `a`, `mx`, `ptr`, `exists` en `redirect`-verwijzingen tellen mee, ook geneste includes van externe diensten). Kom je boven de 10 lookups, dan geeft SPF `permerror` en faalt de controle.

### 2. DKIM (DomainKeys Identified Mail)

De verzendende mailserver ondertekent uitgaande berichten met een **private key** en zet een `DKIM-Signature`-header in de mail met onder meer `d=` (domein) en `s=` (selector). De ontvangende server haalt de **public key** op via `<selector>._domainkey.<domein>` en controleert de handtekening. Bij Microsoft 365 publiceer je hiervoor twee `CNAME`-records (`selector1._domainkey` en `selector2._domainkey`) zodat sleutels eenvoudig geroteerd kunnen worden.

### 3. DMARC en alignment

Belangrijkste tags in het `_dmarc`-record:

| Tag | Voorbeeld | Betekenis |
| --- | --- | --- |
| `v` | `v=DMARC1` | Versie (moet als eerste staan) |
| `p` | `p=none` / `quarantine` / `reject` | Beleid voor het hoofddomein bij mislukte DMARC-controle |
| `sp` | `sp=reject` | Afwijkend beleid voor subdomeinen (zonder `sp` geldt `p`) |
| `pct` | `pct=25` | Percentage van de falende berichten waarop het beleid wordt toegepast (voor geleidelijke uitrol) |
| `adkim` / `aspf` | `adkim=r; aspf=r` | Alignment: `r` (*relaxed*, subdomeinen toegestaan) of `s` (*strict*, exact hetzelfde domein) |
| `rua` | `rua=mailto:dmarc@contoso.example` | Adres voor dagelijkse geaggregeerde XML-rapporten |
| `ruf` | `ruf=mailto:dmarc-ruf@contoso.example` | Optioneel adres voor gedetailleerde foutmeldingen (veel grote mailproviders sturen dit om privacyredenen niet meer) |

Voorbeeld van een complete set DNS-records voor fictief domein `contoso.example` (wijziging in de externe DNS-zone):

```text change
; SPF-record (maximaal EEN v=spf1 record per domein)
contoso.example.                  IN TXT   "v=spf1 ip4:192.0.2.25 include:spf.protection.outlook.com -all"

; DKIM-records (voorbeeld met selector1 als CNAME voor een cloudmaildienst)
selector1._domainkey.contoso.example. IN CNAME selector1-contoso-example._domainkey.contoso.onmicrosoft.com.

; DMARC-record (eindfase met handhaving en rapportage)
_dmarc.contoso.example.           IN TXT   "v=DMARC1; p=reject; sp=reject; adkim=r; aspf=r; rua=mailto:dmarc-reports@contoso.example"
```

Voor een **geparkeerd domein** (een domeinnaam die je wel bezit, maar waarmee je nooit e-mail verstuurt) voorkom je misbruik met deze twee regels:

```text change
parked.example.                   IN TXT   "v=spf1 -all"
_dmarc.parked.example.            IN TXT   "v=DMARC1; p=reject; sp=reject; rua=mailto:dmarc-reports@contoso.example"
```

## Gefaseerde uitrol van DMARC

Schakel nooit zonder voorbereiding direct over op `p=reject`, anders raken legitieme facturen, webformulieren of nieuwsbrieven geblokkeerd. Volg deze stappen:

1. **Inventariseer alle verzendende systemen**: denk naast Exchange/Google Workspace ook aan boekhoudpakketten, CRM, ticketingsysteem, website-contactformulieren en scan-to-email op printers.
2. **Richt SPF en DKIM in** voor elke legitieme verzender en gebruik bij voorkeur eigen subdomeinen voor externe mailtools (bijv. `mail.nieuwsbrief.contoso.example`).
3. **Start met monitoring (`p=none`)**: publiceer `_dmarc` met `p=none` en een `rua`-adres. Verzamel 2 tot 4 weken rapporten en analyseer via een DMARC-rapportagetool welke bronnen nog falen.
4. **Los afwijkingen op**: voeg vergeten bronnen toe aan SPF/DKIM en controleer of het domein van SPF of DKIM aansluit (*aligned*) op het zichtbare `From:`-domein.
5. **Bouw handhaving op**: ga naar `p=quarantine; pct=25`, verhoog naar `p=quarantine; pct=100` en schakel pas na enkele storingsvrije weken over op `p=reject`.

## Controleren via de command-line

Op Linux met `dig` de SPF-, DMARC- en DKIM-records opvragen (alleen lezen):

```bash safe
dig +short TXT contoso.example
dig +short TXT _dmarc.contoso.example
dig +short TXT selector1._domainkey.contoso.example
dig +short CNAME selector1._domainkey.contoso.example
```

Op Windows met PowerShell (`Resolve-DnsName`) dezelfde records controleren (alleen lezen):

```powershell safe
Resolve-DnsName -Name "contoso.example" -Type TXT | Select-Object Name, Strings
Resolve-DnsName -Name "_dmarc.contoso.example" -Type TXT | Select-Object Name, Strings
Resolve-DnsName -Name "selector1._domainkey.contoso.example" -Type CNAME
```

## Voorbeelduitvoer

Voorbeelduitvoer van de `dig`-controles op fictief domein `contoso.example`:

```text output
$ dig +short TXT contoso.example
"v=spf1 ip4:192.0.2.25 include:spf.protection.outlook.com -all"

$ dig +short TXT _dmarc.contoso.example
"v=DMARC1; p=reject; sp=reject; adkim=r; aspf=r; rua=mailto:dmarc-reports@contoso.example"
```

Voorbeeld van een geslaagde `Authentication-Results`-header in een ontvangen testmail:

```text output
Authentication-Results: mx.ontvanger.example;
    spf=pass (sender IP is 192.0.2.25) smtp.mailfrom=beheer@contoso.example;
    dkim=pass header.d=contoso.example header.s=selector1;
    dmarc=pass (p=REJECT sp=REJECT) header.from=contoso.example
```

## Veelvoorkomende fouten

- **Twee aparte `v=spf1`-records aanmaken op hetzelfde domein.** Volgens RFC 7208 mag er maar één SPF-record per domein bestaan; bij twee records geven ontvangende servers `permerror`. Voeg alle bronnen samen in één record.
- **Meer dan 10 DNS-lookups in SPF.** Een handvol `include:`-verwijzingen naar clouddiensten tikt intern al snel boven de 10 lookups aan. Verwijder overbodige `mx`/`a`-termen of verplaats externe diensten naar een subdomein.
- **Alleen SPF instellen zonder DKIM.** Zodra een ontvanger e-mail automatisch doorstuurt, verandert het verzendende IP-adres en breekt SPF. Met DKIM blijft de authenticatie en DMARC wel slagen.
- **Vergeten dat DMARC om alignment vraagt.** Als een marketingtool met zijn eigen domein DKIM ondertekent (`d=maildienst.example`) terwijl het zichtbare `From:`-adres `@contoso.example` is, slaagt DKIM technisch wel maar **faalt** DMARC alsnog op alignment.
- **Typefouten in recordnamen.** DMARC moet exact op `_dmarc` staan (met liggend streepje) en DKIM op `<selector>._domainkey`. Sommige DNS-panelen voegen automatisch de domeinnaam toe, waardoor je per ongeluk `_dmarc.contoso.example.contoso.example` aanmaakt.

## Controle achteraf

1. Verifieer met `dig` of `Resolve-DnsName` dat er precies één `v=spf1`-record, een geldig `_dmarc`-record en een bereikbaar DKIM-record bestaan.
2. Tel het totale aantal SPF DNS-lookups (inclusief geneste `include:`-records) en controleer dat dit maximaal 10 is.
3. Stuur een testmail vanaf elke belangrijke verzendbron naar een extern testadres en controleer in de berichtheaders dat `spf=pass`, `dkim=pass` en `dmarc=pass` verschijnen.
4. Controleer na 24–48 uur of de eerste DMARC-rapporten binnenkomen op het ingestelde `rua`-adres.

---
id: password-hashing-encryptie-symmetrisch-asymmetrisch
title: Hashing, wachtwoordopslag en symmetrische versus asymmetrische encryptie
category: security
subcategory: Cryptografie
description: Verschil tussen encoding, hashing, password hashing met salt en symmetrische versus asymmetrische encryptie (AES, RSA, ECC), inclusief hybride versleuteling en praktijkvoorbeelden met OpenSSL en PowerShell.
kind: concept
platform: Platformonafhankelijk (Linux, Windows, OpenSSL, PowerShell)
difficulty: gemiddeld
tech: [Cryptografie, OpenSSL, AES, RSA, SHA-256, Argon2, bcrypt, PowerShell]
tags: [cryptografie, encryptie, versleuteling, hashing, password hashing, salt, pepper, argon2, bcrypt, pbkdf2, scrypt, sha256, md5, symmetrisch, asymmetrisch, aes, rsa, ecc, public key, private key, hybride encryptie, encoding, base64, openssl, get-filehash, sha256sum]
wp: [B1-K2-W1, B1-K3-W1, P2-K1-W1, P2-K2-W1]
related: [pki-certificaten-uitleg, tls-certificaten-openssl, windows-bitlocker-schijfversleuteling, linux-ssh-sleutels, wachtwoordbeleid-laps, powershell-secrets-credentials]
rights: Geen verhoogde rechten nodig voor algemene OpenSSL- en hash-commando's
status: general
errorcodes: []
source: OWASP Password Storage Cheat Sheet | https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html | official | niet live gecontroleerd (2026-12)
source: NIST SP 800-63B - Digital Identity Guidelines | https://pages.nist.gov/800-63-3/sp800-63b.html | official | niet live gecontroleerd (2026-12)
source: OpenSSL Documentatie | https://www.openssl.org/docs/ | official | niet live gecontroleerd (2026-12)
---
## Doel

In IT-beheer kom je cryptografie dagelijks tegen: bij wachtwoordopslag in `/etc/shadow` of applicatiedatabases, bij HTTPS/TLS, SSH-sleutels, BitLocker-schijfversleuteling en versleutelde back-ups. Door precies te begrijpen wat het verschil is tussen **encoding**, **hashing**, **password hashing** en **symmetrische of asymmetrische encryptie**, maak je veilige configuratiekeuzes en herken je onveilige implementaties direct.

## Encoding, hashing en encryptie vergeleken

| Techniek | Omkeerbaar? | Sleutel nodig? | Doel | Praktijkvoorbeeld |
| --- | --- | --- | --- | --- |
| **Encoding** (`Base64`, URL-encoding) | Ja, door iedereen zonder geheim | Nee | Gegevens veilig in een bepaald tekstformaat vervoeren | E-mailbijlagen (MIME), certificaatbestanden (PEM) |
| **Cryptografische hash** (`SHA-256`, `SHA-512`) | Nee (eenrichtingsfunctie) | Nee | **Integriteit** bewijzen: één gewijzigde bit geeft een totaal andere hash | Controleren van een gedownloade ISO of back-uparchief |
| **Password hashing** (`Argon2id`, `bcrypt`, `scrypt`, `PBKDF2`) | Nee (bewust traag + unieke salt) | Nee (wel salt; optioneel pepper) | **Wachtwoorden veilig opslaan** zodat offline kraken extreem traag is | Gebruikersdatabase, Linux `/etc/shadow` (`yescrypt`/`SHA-512-crypt`) |
| **Encryptie** (`AES-256`, `ChaCha20`, `RSA`, `ECC`) | Ja, uitsluitend met de juiste sleutel | Ja | **Vertrouwelijkheid** waarborgen (en bij asymmetrisch ook digitale handtekeningen) | BitLocker, TLS/HTTPS, VPN, versleutelde back-ups |

> [!WAARSCHUWING] **Base64 is geen versleuteling.** Iedereen kan een Base64-string in een seconde terugvertalen naar leesbare tekst. Bewaar nooit wachtwoorden of API-sleutels "verstopt" met alleen Base64.

## Wachtwoordopslag: waarom gewone SHA-256 niet genoeg is

Een gewone hashfunctie zoals `SHA-256` is ontworpen om razendsnel te zijn. Dat is ideaal voor het controleren van grote bestanden, maar gevaarlijk voor wachtwoorden: als een gebruikersdatabase uitlekt, kan een aanvaller met moderne GPU's miljarden wachtwoorden per seconde door `SHA-256` halen.

Daarom vraagt veilige wachtwoordopslag om drie eigenschappen:

1. **Unieke salt per wachtwoord**: een willekeurige tekenreeks die aan elk wachtwoord wordt toegevoegd vóór het hashen en naast de hash wordt opgeslagen. Twee gebruikers met hetzelfde wachtwoord krijgen zo een totaal verschillende hash, en vooraf berekende woordenlijsten (*rainbow tables*) worden waardeloos.
2. **Instelbare werkfactor (bewust traag)**: algoritmen zoals **Argon2id** (eerste keus volgens OWASP), **bcrypt**, **scrypt** en **PBKDF2** maken elke hashberekening opzettelijk kostbaar in CPU-tijd en (bij Argon2id/scrypt) werkgeheugen.
3. **Geen verouderde algoritmen**: gebruik nooit `MD5` of `SHA-1` voor beveiliging of wachtwoorden.

In Linux `/etc/shadow` herken je het gebruikte hash-algoritme aan het voorvoegsel tussen dollartekens: `$y$` (yescrypt, modern standaard op recente Debian/Ubuntu), `$6$` (SHA-512-crypt), `$2b$` (bcrypt) en het verouderde `$1$` (MD5-crypt).

## Symmetrische versus asymmetrische encryptie

| Eigenschap | Symmetrische encryptie | Asymmetrische encryptie (Public-Key) |
| --- | --- | --- |
| **Sleutels** | Eén gedeelde geheime sleutel voor versleutelen én ontsleutelen | Een sleutelpaar: **public key** (mag gedeeld worden) en **private key** (strikt geheim) |
| **Snelheid** | Zeer snel (geschikt voor gigabytes aan data) | Relatief traag (alleen geschikt voor kleine hoeveelheden data of sleutels) |
| **Sleuteluitwisseling** | Lastig over een onveilig netwerk (hoe deel je de sleutel veilig?) | Eenvoudig: de publieke sleutel mag openbaar zijn |
| **Moderne algoritmen** | `AES-256-GCM`, `AES-128-GCM`, `ChaCha20-Poly1305` | `RSA` (minimaal 2048/3072 bit), `ECC` (`ECDSA`, `Ed25519`, `ECDHE`) |
| **Verouderd / vermijden** | `DES`, `3DES`, `RC4`, `AES-ECB` | `RSA-1024`, `DSA` |
| **Typisch gebruik** | BitLocker, LUKS, database-encryptie, back-ups, bulkdata in TLS/VPN | TLS-handshake, SSH-key authenticatie, digitale handtekeningen, S/MIME |

### Hybride encryptie (het beste van twee werelden)

Protocollen zoals **TLS (HTTPS)** en **PGP** combineren beide vormen. Tijdens de opbouw van een verbinding gebruiken client en server **asymmetrische cryptografie** om identiteit te verifiëren (via certificaat en digitale handtekening) en veilig een tijdelijke gedeelde sessiesleutel overeen te komen (bijvoorbeeld via ECDHE). Daarna wordt het eigenlijke dataverkeer razendsnel versleuteld met **symmetrische encryptie** (zoals `AES-256-GCM`).

## Praktische commando's

Integriteitshash (SHA-256) van een bestand berekenen op Linux (alleen lezen):

```bash safe
sha256sum rapport.txt
```

Dezelfde SHA-256-controle in PowerShell op Windows (alleen lezen):

```powershell safe
Get-FileHash -Path .\rapport.txt -Algorithm SHA256
```

Een gesalte wachtwoordhash (SHA-512-crypt) genereren voor Linux-configuraties zonder het wachtwoord in de commandogeschiedenis achter te laten (alleen lezen, vraagt interactief om het wachtwoord):

```bash safe
openssl passwd -6
```

Een bestand symmetrisch versleutelen en weer ontsleutelen met OpenSSL (`AES-256-CBC` met `PBKDF2` en salt; maakt nieuwe bestanden aan):

```bash change
openssl enc -aes-256-cbc -pbkdf2 -iter 600000 -salt -in geheim.txt -out geheim.txt.enc
openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -in geheim.txt.enc -out geheim-herstel.txt
```

Een asymmetrisch RSA-3072 sleutelpaar aanmaken, een bestand digitaal ondertekenen met de private key en de handtekening verifiëren met de public key (maakt sleutel- en handtekeningbestanden aan):

```bash change
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out private.pem
chmod 600 private.pem
openssl pkey -in private.pem -pubout -out public.pem
openssl dgst -sha256 -sign private.pem -out rapport.sig rapport.txt
```

Handtekening verifiëren met alleen de publieke sleutel (alleen lezen):

```bash safe
openssl dgst -sha256 -verify public.pem -signature rapport.sig rapport.txt
```

### Belangrijkste opties uitgelegd

| Optie | Betekenis |
| --- | --- |
| `openssl enc -aes-256-cbc` | Kiest AES met 256-bits sleutellengte in CBC-modus |
| `-pbkdf2 -iter 600000` | Leidt de encryptiesleutel veilig en vertraagd af uit het wachtwoord |
| `-salt` | Voegt een willekeurige salt toe zodat dezelfde invoer nooit dezelfde uitvoer geeft |
| `-d` | Ontsleutelen (*decrypt*) in plaats van versleutelen |
| `openssl dgst -sha256 -sign` | Berekent een SHA-256-hash en tekent die met de private key |
| `chmod 600 private.pem` | Beperkt lees- en schrijfrechten op de privésleutel uitsluitend tot de eigenaar |

## Voorbeelduitvoer

Voorbeelduitvoer van bestandshashing en het verifiëren van een digitale handtekening (fictief bestand):

```text output
$ sha256sum rapport.txt
8b1a9953c4611296a827abf8c47804d7a1d2c3b4e5f60718293a4b5c6d7e8f90  rapport.txt

$ openssl dgst -sha256 -verify public.pem -signature rapport.sig rapport.txt
Verified OK
```

Als er ook maar één teken in `rapport.txt` wordt aangepast na het ondertekenen, meldt `openssl dgst -verify` direct `Verification Failure`.

## Veelvoorkomende fouten

- **Wachtwoorden versleutelen in plaats van hashen.** Als een applicatie wachtwoorden kan terugrekenen met een sleutel, kan een aanvaller na het stelen van die sleutel alle wachtwoorden in één keer in leesbare tekst inzien.
- **Een symmetrische sleutel of wachtwoord meesturen via hetzelfde kanaal.** Een versleuteld ZIP- of OpenSSL-bestand mailen én het wachtwoord in dezelfde e-mail (of een direct antwoord daarop) zetten heft de beveiliging grotendeels op. Deel het wachtwoord altijd via een apart kanaal (*out-of-band*, bijv. telefonisch of via een wachtwoordkluis).
- **Private keys in Git of gedeelde netwerkmappen zetten.** Zodra een `.pem`- of `.key`-bestand in een repository of openbare share belandt, moet je de sleutel als gecompromitteerd beschouwen en direct intrekken en vervangen.
- **Verouderde modes zoals `AES-ECB` gebruiken.** ECB versleutelt identieke blokken op dezelfde manier, waardoor patronen in de data zichtbaar blijven. Gebruik moderne geauthenticeerde modes zoals `AES-GCM` of `ChaCha20-Poly1305` waar beschikbaar.
- **Vergeten een herstelsleutel veilig te bewaren.** Versleuteling zonder veilig sleutelbeheer (bijv. BitLocker zonder opslag van de recovery key in AD/Entra ID of back-up zonder offline sleutel) leidt bij een storing tot permanent dataverlies.

## Controle achteraf

1. Verifieer bij bestandsintegriteit de hash met `sha256sum -c` (Linux) of `Get-FileHash` (PowerShell) tegen de opgegeven bronwaarde.
2. Controleer of privésleutels op Linux minimaal bestandsrechten `600` (`-rw-------`) hebben met `stat -c "%a %n" private.pem` en op Windows alleen toegankelijk zijn voor de eigenaar/service.
3. Controleer bij applicaties en servers of verouderde algoritmen (`MD5`, `SHA-1`, `DES`, `3DES`, `RC4`) nergens meer voor beveiligingsdoeleinden worden gebruikt.

---
id: cis-benchmarks-security-baselines
title: CIS Benchmarks en Microsoft Security Baselines toepassen
category: security
subcategory: Hardening
description: Systemen aantoonbaar en herhaalbaar harden met CIS Benchmarks (Level 1 en Level 2) en Microsoft Security Baselines, inclusief OpenSCAP, GPO-import, testfasen en afwijkingsbeheer.
kind: procedure
platform: Windows 10/11, Windows Server 2019/2022, Linux (Ubuntu/Debian/RHEL)
difficulty: gemiddeld
tech: [CIS Benchmarks, Security Baselines, GPO, OpenSCAP, Hardening, Intune]
tags: [cis, cis benchmark, level 1, level 2, security baseline, microsoft security compliance toolkit, sct, policy analyzer, lgpo, hardening, compliance, openscap, oscap, scap, gpo, intune baseline, auditing, afwijkingsbeheer, exceptions]
wp: [B1-K1-W3, B1-K2-W1, P2-K1-W1, P2-K2-W1]
related: [hardening-checklist-windows-linux, gpo-beheer-powershell, intune-apparaatbeheer-concept, wachtwoordbeleid-laps, ssh-hardening, wijzigingsbeheer-rfc-sjabloon]
rights: Domain Admin / GPO-beheerrechten op Windows of sudo/root op Linux
status: general
errorcodes: []
source: CIS Benchmarks - Center for Internet Security | https://www.cisecurity.org/cis-benchmarks | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Security Compliance Toolkit (SCT) | https://learn.microsoft.com/en-us/windows/security/operating-system-security/device-management/windows-security-configuration-framework/security-compliance-toolkit-10 | official | niet live gecontroleerd (2026-12)
source: OpenSCAP Project | https://www.open-scap.org/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Losse hardening-acties zijn gevoelig voor menselijke fouten en lastig aan te tonen bij audits. Een **security baseline** — zoals een **CIS Benchmark** of een **Microsoft Security Baseline** — biedt een door experts onderhouden, gestandaardiseerde lijst met beveiligingsinstellingen per besturingssysteem of applicatie. Hiermee maak je hardening consistent, meetbaar en herhaalbaar over al je servers en werkstations.

## CIS Benchmarks versus Microsoft Security Baselines

| Kenmerk | CIS Benchmarks | Microsoft Security Baselines |
| --- | --- | --- |
| **Uitgever** | Center for Internet Security (onafhankelijke non-profit) | Microsoft (onderdeel van Security Compliance Toolkit en Intune) |
| **Doelplatformen** | Zeer breed: Windows, Linux (Ubuntu, Debian, RHEL), macOS, Cisco, VMware, Docker, PostgreSQL, M365, Azure | Microsoft-ecosysteem: Windows 10/11, Windows Server, Edge, Microsoft 365 Apps |
| **Niveaus / profielen** | Level 1 (basis) en Level 2 (streng / hoog risico), vaak per rol (bijv. Server vs Workstation, Domain Controller vs Member Server) | Eén aanbevolen baseline per OS-versie en rol (Domain Controller, Member Server, Client) |
| **Uitrol en tooling** | PDF-gidsen (gratis na registratie), geautomatiseerde builds/scans via OpenSCAP, Ansible of CIS-CAT | Kant-en-klare GPO-back-ups, **Policy Analyzer**, **LGPO.exe** en ingebouwde Intune-baselines |

### CIS Level 1 versus Level 2

| Profiel | Doelgroep | Impact op bruikbaarheid | Advies voor MBO-4 / standaard MKB-beheer |
| --- | --- | --- | --- |
| **Level 1** | Algemene bedrijfsomgevingen | Laag: praktische, snelle beveiligingswinst zonder normale applicaties te breken | **Start hier altijd mee** als standaardnorm |
| **Level 2** | Omgevingen met verhoogd risico (*defense in depth*) | Hoger: kan oudere software, remote tools of gemakfuncties blokkeren | Pas gericht geselecteerde regels toe op kritieke systemen (zoals DC's of financiële servers) |

## Stapsgewijze invoerprocedure

Een baseline direct op de hele productieomgeving zetten leidt bijna altijd tot uitval van oudere applicaties, printers of beheertools. Werk daarom volgens dit vaste proces:

1. **Nulmeting uitvoeren**: exporteer de huidige GPO's of scan een representatieve server met OpenSCAP om het startpunt te kennen.
2. **Baseline vergelijken met de praktijk**: bekijk met Policy Analyzer (Windows) of het SCAP-rapport (Linux) welke instellingen afwijken en welke mogelijk impact hebben op bestaande diensten (zoals SMB-signing, NTLM-restricties of auditbeleid).
3. **Afwijkingen (*exceptions*) vastleggen**: kan een applicatie een bepaalde regel echt niet aan? Documenteer de regel-ID, de technische reden, een compenserende maatregel en een herbeoordelingsdatum.
4. **Pilot in een test-OU of test-VM**: pas de baseline eerst toe op één testserver en enkele pilot-werkstations. Test aanmelden, printen, netwerkshares, back-ups en applicaties.
5. **Gefaseerd uitrollen via wijzigingsbeheer (RFC)**: rol uit per groep (bijv. eerst werkstations, dan Member Servers, en Domain Controllers altijd als eigen, zorgvuldig geteste stap).
6. **Periodiek her-scannen op *configuration drift***: controleer maandelijks of per kwartaal of systemen nog voldoen en werk baselines bij wanneer een nieuwe OS-versie verschijnt.

## Praktische commando's

### Windows: huidige instellingen bekijken en baseline importeren in een pilot-GPO

Huidige toegepaste GPO's op een Windows-machine controleren (alleen lezen):

```cmd safe admin
gpresult /r /scope:computer
```

Huidige lokale beveiligingsinstellingen exporteren naar een tekstbestand voor vergelijking met Policy Analyzer (maakt exportbestand aan):

```cmd change admin
secedit /export /cfg C:\Temp\huidige-security-policy.inf
```

Een gedownloade Microsoft Security Baseline importeren in een **nieuwe, losse pilot-GPO** (koppel deze daarna alleen aan een test-OU, nooit direct aan de domeinroot; wijzigt AD GPO's):

```powershell change admin
Import-GPO -BackupGpoName "MSFT Windows Server 2022 - Member Server" `
    -Path "C:\Temp\SCT-Baseline\GPOs" `
    -TargetName "SEC-Baseline-Server2022-Pilot" `
    -CreateIfNeeded
```

> [!VERIFIEER] De exacte waarde van `-BackupGpoName` en de mapstructuur verschillen per downloadversie van de Microsoft Security Compliance Toolkit (SCT). Controleer eerst de namen in `manifest.xml` of via de Group Policy Management Console (GPMC) na het uitpakken.

### Linux: CIS-compliance meten met OpenSCAP (alleen audit)

Beschikbare profielen in een geïnstalleerde SCAP-datastream bekijken (alleen lezen):

```bash safe
oscap info /usr/share/xml/scap/ssg/content/ssg-ubuntu2204-ds.xml
```

Een volledige, niet-wijzigende compliance-scan uitvoeren tegen het CIS Level 1 Server-profiel en het resultaat opslaan als XML en HTML-rapport (wijzigt geen systeeminstellingen; schrijft rapportbestanden naar `/tmp`):

```bash safe admin
sudo oscap xccdf eval \
    --profile xccdf_org.ssgproject.content_profile_cis_level1_server \
    --results /tmp/cis-results.xml \
    --report /tmp/cis-report.html \
    /usr/share/xml/scap/ssg/content/ssg-ubuntu2204-ds.xml
```

> [!VERIFIEER] De bestandsnaam van de SCAP-datastream (zoals `ssg-ubuntu2204-ds.xml` of `ssg-rhel9-ds.xml`) en de exacte profiel-ID verschillen per distributie en versie van het pakket `scap-security-guide`. Op Ubuntu Pro wordt daarnaast vaak de Ubuntu Security Guide (`usg`) gebruikt.

> [!GEVAAR] Gebruik bij `oscap xccdf eval` **nooit** zonder voorafgaand testen de vlag `--remediate` op een productieserver. Automatische remediatie past direct SSH, PAM, firewall en bestandssysteeminstellingen aan, waardoor applicaties kunnen stoppen of beheerders worden buitengesloten.

### Belangrijkste opties uitgelegd

| Commando / optie | Betekenis |
| --- | --- |
| `gpresult /r /scope:computer` | Toont samengevat welke computer-GPO's op het systeem actief zijn |
| `secedit /export /cfg ...` | Exporteert lokale beveiligingsinstellingen voor vergelijking met een baseline |
| `Import-GPO -CreateIfNeeded` | Importeert een GPO-back-up in een nieuwe (of bestaande) doel-GPO zonder andere GPO's te raken |
| `oscap info <bestand>` | Somt alle beschikbare compliance-profielen en profiel-ID's in een datastream op |
| `oscap xccdf eval --profile ...` | Voert een alleen-lezen audit uit tegen het gekozen CIS-profiel |
| `--results` / `--report` | Slaat de uitkomst op als machineleesbare XML en overzichtelijk HTML-rapport |

## Voorbeelduitvoer

Voorbeelduitvoer van een OpenSCAP-audit op een Linux-testserver `srv-app01.contoso.local` (ingekort):

```text output
Title   Ensure SSH root login is disabled
Rule    xccdf_org.ssgproject.content_rule_sshd_disable_root_login
Result  pass

Title   Ensure auditing for processes that start prior to auditd is enabled
Rule    xccdf_org.ssgproject.content_rule_grub2_audit_argument
Result  fail

Title   Ensure password reuse is limited
Rule    xccdf_org.ssgproject.content_rule_accounts_password_pam_pwhistory_remember
Result  fail

--- Samenvatting (voorbeeld) ---
Pass: 148 | Fail: 27 | Not applicable: 19
```

Let op: het rapport (`/tmp/cis-report.html`) toont per `fail` precies welke instelling ontbreekt en hoe je die handmatig of via Ansible gecontroleerd kunt verbeteren.

## Veelvoorkomende fouten

- **Baseline importeren in de `Default Domain Policy`.** Dit maakt terugdraaien en troubleshooten erg lastig. Maak altijd aparte, duidelijk genaamde GPO's per systeemrol (Workstations, Member Servers, Domain Controllers).
- **Direct streven naar 100% score op Level 2.** Een 100%-score is zelden realistisch en veroorzaakt onnodige storingen. Een gedocumenteerde 92% op Level 1 met goedgekeurde uitzonderingen is in de praktijk veel sterker en beter beheerbaar.
- **Vergeten te testen op legacy-afhankelijkheden.** Het uitschakelen van SMBv1, verouderde TLS-versies of NTLMv1 is sterk aanbevolen, maar controleer eerst of oude scanners, ERP-koppelingen of NAS-apparaten dit nog gebruiken.
- **Eenmalig harden en nooit meer meten.** Zonder periodieke her-scan zorgen ad-hoc wijzigingen en nieuwe servers binnen enkele maanden voor grote *configuration drift*.

## Controle achteraf

1. Verifieer op Windows met `gpresult /r /scope:computer` (of een HTML-rapport via `gpresult /h`) dat de pilot-GPO daadwerkelijk is toegepast zonder WMI- of rechtenfouten.
2. Voer op Linux na het doorvoeren van verbeteringen opnieuw `oscap xccdf eval` uit en vergelijk het aantal `fail`-meldingen met de nulmeting.
3. Controleer dat alle kritieke diensten (aanmelden, DNS/AD, webapps, database, back-up en monitoring) na een herstart van het pilotsysteem foutloos werken.
4. Sla het nulmetingsrapport, het eindrapport en het afwijkingsregister op bij de beheer- en auditdocumentatie.

---
id: edr-xdr-antivirus-detectie
title: Antivirus (AV), EDR en XDR: detectie en respons op endpoints
category: security
subcategory: Detectie
description: Verschil tussen traditionele antivirus, EDR en XDR, uitleg over signature- en gedragsdetectie, een praktisch triagepad met beslismomenten en Windows Defender-controles met PowerShell.
kind: concept
platform: Windows 10/11, Windows Server, Linux (platformonafhankelijk concept)
difficulty: gemiddeld
tech: [Antivirus, EDR, XDR, Microsoft Defender, SIEM, Endpoint Security]
tags: [edr, xdr, antivirus, av, epp, endpoint protection, detectie, respons, signature, heuristiek, gedragsdetectie, behavioral, living off the land, lotl, fileless, isolatie, containment, triage, false positive, true positive, microsoft defender, mde, soc, siem, 1116, 1117, 5001, 5007]
wp: [B1-K1-W3, B1-K2-W2, P2-K2-W1, P2-K2-W2]
related: [windows-defender-mpcomputerstatus, malware-ransomware-incident-procedure, verdachte-processen-netwerkverbindingen, logbeheer-siem-concept, incidentrespons-fasen, gecompromitteerd-account-afhandelen]
rights: Lokale Administrator-rechten vereist voor het uitlezen van dreigingsdetecties, uitsluitingen en volledige proces-commandoregels
status: general
errorcodes: [1116, 1117, 5001, 5007]
source: NIST - Endpoint Detection and Response (Glossary) | https://csrc.nist.gov/glossary/term/endpoint_detection_and_response | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Microsoft Defender for Endpoint | https://learn.microsoft.com/en-us/defender-endpoint/microsoft-defender-endpoint | official | niet live gecontroleerd (2026-12)
source: MITRE ATT&CK Framework | https://attack.mitre.org/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Aanvallers verspreiden allang niet meer alleen bekende `.exe`-virussen. Ze misbruiken vaak ingebouwde beheertools zoals PowerShell, WMI of `rundll32.exe` (*Living off the Land*) en laden schadelijke code rechtstreeks in het werkgeheugen (*fileless malware*). Traditionele antivirus ziet zo'n aanval vaak niet. Dit artikel legt het verschil uit tussen **AV**, **EDR** en **XDR**, hoe moderne detectie werkt en hoe je een melding gestructureerd beoordeelt (triage).

## Antivirus (AV/EPP), EDR en XDR vergeleken

| Kenmerk | Traditionele Antivirus (AV / EPP) | EDR (Endpoint Detection & Response) | XDR (Extended Detection & Response) |
| --- | --- | --- | --- |
| **Scope** | Alleen bestanden en basale processen op het endpoint | Volledige telemetrie op het endpoint (processen, register, netwerk, geheugen, aanmeldingen) | Correleert telemetrie over **meerdere lagen**: endpoints + e-mail + identiteit (Entra ID/AD) + cloud + netwerk |
| **Detectiemethode** | Vooral signatures (hashes/patronen) en eenvoudige heuristiek | Gedragsanalyse, procesbomen, MITRE ATT&CK-technieken, threat hunting | Cross-domain correlatie (koppelt losse zwakke signalen tot één compleet incident) |
| **Respons** | Bestand blokkeren of in quarantaine plaatsen | Live-respons: host op afstand isoleren van het netwerk, proces stoppen, forensisch pakket ophalen | Gecoördineerde respons over lagen heen: host isoleren, gebruikerssessie intrekken én phishingmail uit alle mailboxen verwijderen |
| **Sterkte** | Lichtgewicht eerste verdedigingslinie tegen bekende malware | Ziet *hoe* een aanvaller binnendringt en zich beweegt, ook zonder kwaadaardig bestand | Geeft direct het volledige aanvalsverhaal van phishingmail tot cloudaccount |

> [!INFO] **EDR/XDR versus SIEM:** EDR en XDR zijn gespecialiseerd in diepe telemetrie en snelle respons op endpoints en gekoppelde beveiligingslagen. Een **SIEM** verzamelt daarnaast logs van álle overige bronnen (switches, firewalls, Linux-servers, ERP-applicaties) voor langdurige opslag, compliance en brede correlatie. Veel organisaties gebruiken beide naast elkaar.

## Detectiemethoden uitgelegd

1. **Signature-gebaseerde detectie**: vergelijkt bestandshashes en bekende bytepatronen met een database. Zeer snel en weinig foutmeldingen, maar werkt alleen tegen reeds bekende malware.
2. **Heuristiek en cloud-reputatie**: beoordeelt onbekende bestanden op verdachte eigenschappen (zoals ontbrekende digitale handtekening, inpakken/obfuscatie of zeldzaamheid in de cloud).
3. **Gedragsdetectie (*behavioral detection*)**: let op **wat een proces doet** in plaats van hoe het bestand heet. Voorbeelden:
   - `WINWORD.EXE` start een verborgen `powershell.exe` met gecodeerde opdrachten (`-EncodedCommand`).
   - Een onbekend proces probeert het geheugen van `lsass.exe` te lezen (wachtwoorddiefstal).
   - Een proces roept `vssadmin delete shadows` aan om schaduwkopieën te wissen (typisch voor ransomware).
4. **Cross-domain correlatie (XDR)**: koppelt bijvoorbeeld een aangeklikte phishinglink in e-mail, een verdacht script op `WKS-FIN04` en een ongebruikelijke aanmelding in Entra ID vanuit een ander land tot één incident met hoge prioriteit.

## Diagnosepad: een AV/EDR-melding triageren

Volg dit stappenplan met beslismomenten zodra er een beveiligingsmelding binnenkomt:

1. **Verzamel de basiscontext** uit de melding: tijdstip, hostnaam (bijv. `WKS-FIN04`), aangemelde gebruiker, bestandsnaam/pad, SHA-256-hash, **parent-proces** en volledige **commandoregel** (`CommandLine`).
2. **Controleer de procesboom**: klopt het parent-child verband? Dat `explorer.exe` of een geplande beheertaak een getekend onderhoudsscript start kan legitiem zijn; dat een browser, PDF-lezer of Office-document `cmd.exe` of `powershell.exe` start is bijna altijd verdacht.
3. **Beslismoment — Is de actie aantoonbaar verwacht en goedgekeurd?**
   - **Nee of bij twijfel (ernstige melding)**: behandel als potentieel incident (*True Positive*). **Isoleer het endpoint** direct via de EDR-console (of trek de netwerkkabel eruit / schakel wifi uit; zet het apparaat **niet** direct uit zodat vluchtig geheugen en telemetrie behouden blijven), blokkeer het betrokken gebruikersaccount of trek sessietokens in en schakel over op de incidentresponsprocedure.
   - **Ja (aantoonbaar legitiem beheer- of applicatieproces)**: leg bewijs vast (ticketnummer, certificaat/hash, bevestiging van eigenaar) voordat je de melding sluit als *False Positive*.
4. **Onderzoek de bredere impact** bij een *True Positive*: zijn dezelfde hash, domeinnaam of gebruikersnaam ook op andere hosts gezien? Controleer aanmeldlogs en uitsluitingen.
5. **Uitzonderingen alleen op maat**: is een uitsluiting bij een bewezen *False Positive* onvermijdelijk, stel deze dan zo smal mogelijk in (op bestands-hash, uitgevercertificaat of exact bestandspad — nooit een hele map zoals `C:\Users` of een hele schijf).

## Praktische controles op Windows (Defender en procesboom)

Status van Microsoft Defender Antivirus, gedragsbewaking en Tamper Protection opvragen (alleen lezen):

```powershell safe
Get-MpComputerStatus | Select-Object AMServiceEnabled, AntivirusEnabled,
    RealTimeProtectionEnabled, BehaviorMonitorEnabled,
    IoavProtectionEnabled, IsTamperProtected, AntivirusSignatureLastUpdated
```

Recente dreigingsdetecties bekijken op een werkstation of server (alleen lezen, verhoogde rechten aanbevolen):

```powershell safe admin
Get-MpThreatDetection |
    Select-Object -First 10 InitialDetectionTime, ProcessName, Resources, ActionSuccess |
    Format-List
```

Controleren of er (verdachte of te brede) uitsluitingen zijn ingesteld — aanvallers proberen soms eigen mappen aan de uitsluitingenlijst toe te voegen (alleen lezen):

```powershell safe admin
Get-MpPreference | Select-Object ExclusionPath, ExclusionProcess, ExclusionExtension
```

Actieve script- en shellprocessen inclusief `ParentProcessId` en volledige `CommandLine` opvragen om verdachte parent-child relaties te herkennen (alleen lezen):

```powershell safe admin
Get-CimInstance Win32_Process |
    Where-Object { $_.Name -match 'powershell|cmd|wscript|cscript|mshta' } |
    Select-Object ProcessId, ParentProcessId, Name, CommandLine |
    Format-List
```

Recente gebeurtenissen in het Microsoft Defender-logboek opvragen, zoals detecties (`1116`), uitgevoerde acties (`1117`), uitgeschakelde real-time bescherming (`5001`) of gewijzigde uitsluitingen (`5007`) (alleen lezen):

```powershell safe admin
Get-WinEvent -FilterHashtable @{
    LogName = 'Microsoft-Windows-Defender/Operational'
    Id      = 1116, 1117, 5001, 5007
} -MaxEvents 15 | Select-Object TimeCreated, Id, Message | Format-Table -Wrap
```

### Belangrijkste velden en log-ID's uitgelegd

| Veld / Event ID | Betekenis | Waar let je op bij triage? |
| --- | --- | --- |
| `RealTimeProtectionEnabled` | Realtime scan bij openen/uitvoeren van bestanden | Moet altijd `True` zijn; onverwacht `False` is een alarmsignaal |
| `BehaviorMonitorEnabled` | Gedragsanalyse op verdachte procesactiviteit | Belangrijk tegen script- en *fileless* aanvallen |
| `IoavProtectionEnabled` | Scant gedownloade bestanden en e-mailbijlagen | Helpt eerste infectie via browser of mail tegenhouden |
| `IsTamperProtected` | Beschermt Defender tegen uitschakelen door malware of lokale admins | Moet op `True` staan via Intune/Defender-portaal |
| Event ID `1116` / `1117` | Malware gedetecteerd (`1116`) en actie uitgevoerd (`1117`) | Controleer of de actie is geslaagd en welk proces de trigger was |
| Event ID `5001` / `5007` | Real-time bescherming uitgeschakeld (`5001`) of configuratie gewijzigd (`5007`) | Aanvallers proberen vaak eerst uitsluitingen toe te voegen of AV uit te zetten |

## Voorbeelduitvoer

Voorbeelduitvoer van `Get-MpComputerStatus` en een verdachte procesinspectie op fictief werkstation `WKS-FIN04`:

```text output
AMServiceEnabled              : True
AntivirusEnabled              : True
RealTimeProtectionEnabled     : True
BehaviorMonitorEnabled        : True
IoavProtectionEnabled         : True
IsTamperProtected             : True
AntivirusSignatureLastUpdated : 01-12-2026 07:15:40

ProcessId       : 6842
ParentProcessId : 4120
Name            : powershell.exe
CommandLine     : powershell.exe -NoP -W Hidden -Enc SQBFAFgAIAAoAE4AZQB3AC0ATwBiAGoAZQBjAHQA...
```

In dit voorbeeld staat alle bescherming netjes aan, maar toont de procescontrole een verborgen (`-W Hidden`) en Base64-gecodeerde (`-Enc`) PowerShell-aanroep. Zoek direct met `Get-Process -Id 4120` op welk parent-proces (bijvoorbeeld `WINWORD.EXE`) dit heeft gestart en isoleer `WKS-FIN04`.

## Veelvoorkomende fouten

- **Te brede uitsluitingen aanmaken (`C:\`, `C:\Temp`, `powershell.exe`).** Malware en ransomware zoeken actief naar uitgesloten mappen en processen om onopgemerkt te kunnen draaien.
- **Tamper Protection uit laten staan.** Zonder Tamper Protection kan een aanvaller met lokale adminrechten real-time protectie en gedragsbewaking zelf uitschakelen.
- **Een melding sluiten zonder de `CommandLine` en het parent-proces te bekijken.** Een legitiem bestand zoals `powershell.exe` of `certutil.exe` is op zichzelf geen virus, maar de argumenten en het aanroepende proces maken het verschil.
- **Niet monitoren of de EDR-agent nog gezond rapporteert.** Een server waarop de EDR-sensor wekenlang offline is, geeft geen enkele melding meer — en lijkt in het dashboard ten onrechte "schoon".
- **Een besmet systeem meteen herinstalleren zonder account- en netwerkcontrole.** Als de aanvaller al een wachtwoord of sessietoken heeft buitgemaakt, komt hij direct terug via een ander apparaat.

## Controle achteraf

1. Controleer op Windows-endpoints dat `RealTimeProtectionEnabled`, `BehaviorMonitorEnabled` en `IsTamperProtected` op `True` staan en dat de definities recent zijn bijgewerkt.
2. Controleer via `Get-MpPreference` (of het centrale EDR-portaal) of alle uitsluitingen gedocumenteerd, tijdelijk geëvalueerd en zo smal mogelijk zijn.
3. Verifieer in de EDR/XDR-console dat alle beheerde servers en werkstations recent contact (*heartbeat*) hebben gemaakt en dat test-alerts goed binnenkomen bij de beheerder of het SOC.

---
id: linux-auditd-beveiligingslogs
title: Linux auditd: beveiligingslogs, auditregels en ausearch
category: security
subcategory: Logging en monitoring
description: Kernel-niveau auditing op Linux inrichten met auditd, persistente regels schrijven in /etc/audit/rules.d/ voor bestandswijzigingen en syscalls, en logs doorzoeken met ausearch en aureport.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS, Debian 12, RHEL/Rocky Linux
difficulty: gevorderd
tech: [Linux, auditd, ausearch, aureport, auditctl, augenrules]
tags: [auditd, auditctl, ausearch, aureport, augenrules, linux auditing, beveiligingslogs, audit.log, rules.d, syscall, watch, fim, file integrity, /etc/passwd, /etc/shadow, sudoers, siem, logging, compliance, cis]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1, P2-K2-W2]
related: [linux-troubleshooting-logs, linux-systemctl-journalctl, logbeheer-siem-concept, hardening-checklist-windows-linux, cis-benchmarks-security-baselines, bewijs-veiligstellen-forensisch]
rights: root- of sudo-rechten vereist voor het installeren, configureren en uitlezen van auditd
status: official
errorcodes: [Operation not permitted, Error sending add rule data request, Rule exists]
source: auditctl(8) man-pagina (Debian) | https://manpages.debian.org/bookworm/auditd/auditctl.8.en.html | official | niet live gecontroleerd (2026-12)
source: ausearch(8) man-pagina (Debian) | https://manpages.debian.org/bookworm/auditd/ausearch.8.en.html | official | niet live gecontroleerd (2026-12)
source: Red Hat Enterprise Linux - Auditing the system | https://docs.redhat.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Standaard Linux-logs zoals `journalctl` en `/var/log/auth.log` laten wel zien wie er via SSH inlogt of `sudo` gebruikt, maar niet automatisch *wie* een gevoelig bestand zoals `/etc/passwd`, `/etc/sudoers` of `/etc/ssh/sshd_config` heeft aangepast of welke specifieke systeemcalls zijn uitgevoerd. Het Linux Audit Framework (**auditd**) logt dit rechtstreeks vanuit de kernel naar `/var/log/audit/audit.log`, bewaart de oorspronkelijke gebruikers-ID (`auid`) ook na `sudo` of `su`, en is een vaste eis in veel CIS Benchmarks.

## Belangrijkste bestanden en hulpmiddelen

| Onderdeel | Pad / commando | Functie |
| --- | --- | --- |
| Daemon-configuratie | `/etc/audit/auditd.conf` | Bepaalt loglocatie, maximale bestandsgrootte, rotatie en gedrag bij volle schijf |
| Persistente regelbestanden | `/etc/audit/rules.d/*.rules` | Hier schrijf je eigen auditregels (worden samengevoegd op alfabetische volgorde) |
| Samengevoegd regelbestand | `/etc/audit/audit.rules` | Automatisch gegenereerd door `augenrules`; **niet** handmatig bewerken |
| Audit-logbestand | `/var/log/audit/audit.log` | Ruwe auditregels (vaak doorgestuurd naar een centrale SIEM) |
| Live beheer | `auditctl` | Huidige status en regels bekijken (`-s`, `-l`) of tijdelijk testen |
| Regels compileren en laden | `augenrules --load` | Voegt `rules.d/*.rules` samen naar `audit.rules` en laadt ze in de kernel |
| Logs doorzoeken | `ausearch` | Gericht zoeken op sleutel (`-k`), tijd (`-ts`), gebruiker of bestand |
| Samenvattende rapporten | `aureport` | Overzichten maken van bestandstoegang, aanmeldingen en afwijkingen |

## Installeren en basisstatus controleren

Op Ubuntu Server / Debian `auditd` en bijbehorende plugins installeren (wijzigt pakketten):

```bash change admin
sudo apt update
sudo apt install -y auditd audispd-plugins
```

Op RHEL, Rocky Linux of AlmaLinux is het pakket `audit` meestal al aanwezig. Controleer de servicestatus, kernel-auditstatus en eventueel al geladen regels (alleen lezen):

```bash safe admin
sudo systemctl status auditd
sudo auditctl -s
sudo auditctl -l
```

Let in de uitvoer van `auditctl -s` op `enabled 1` (actief) en `lost 0` (geen gemiste gebeurtenissen door een te kleine buffer).

## Auditregels opbouwen en persistent maken

Er zijn twee veelgebruikte typen regels:

1. **Bestandswatch (`-w`)**: volgt lees-, schrijf-, uitvoer- of attribuutwijzigingen op een bestand of map.
   - Syntax: `-w /pad/naar/bestand -p rwxa -k sleutelnaam`
   - Rechten bij `-p`: `r` (lezen), `w` (schrijven), `x` (uitvoeren), `a` (attributen zoals `chmod`/`chown`).
   - `-k`: een zelfgekozen label (*key*) waarmee je later razendsnel zoekt met `ausearch -k`.
2. **Syscall-regel (`-a`)**: logt specifieke kernel-aanroepen (zoals `execve` voor gestarte programma's) met filters (`-F`).

Maak een eigen bestand `/etc/audit/rules.d/50-beheer.rules` aan met een praktische basisset (wijzigt configuratie):

```text change admin
# Wijzigingen aan gebruikers- en groepsbestanden
-w /etc/passwd -p wa -k identity
-w /etc/group -p wa -k identity
-w /etc/shadow -p wa -k identity
-w /etc/gshadow -p wa -k identity

# Wijzigingen aan sudo-rechten
-w /etc/sudoers -p wa -k scope
-w /etc/sudoers.d/ -p wa -k scope

# Wijzigingen aan SSH-serverconfiguratie
-w /etc/ssh/sshd_config -p wa -k sshd_config

# Programma's uitgevoerd als root (euid=0) door ingelogde gebruikers (auid>=1000)
-a always,exit -F arch=b64 -S execve -F euid=0 -F auid>=1000 -F auid!=4294967295 -k root_commands
```

### Belangrijkste filteropties bij syscall-regels

| Filter / optie | Betekenis |
| --- | --- |
| `-a always,exit` | Maak een auditregel die logt zodra de systeemcall eindigt |
| `-F arch=b64` | Geldt voor 64-bits systeemcalls (voeg op systemen met 32-bits binaries optioneel ook een `arch=b32`-regel toe) |
| `-S execve` | Volg het starten van uitvoerbare programma's |
| `-F euid=0` | Effectieve UID is `0` (`root`) |
| `-F auid>=1000` | Oorspronkelijke login-UID is een gewone gebruiker (niet een systeemaccount) |
| `-F auid!=4294967295` | Sluit niet-toegewezen (`unset`) audit-UID's van achtergronddaemons uit (nieuwere versies ondersteunen ook `auid!=unset`) |

Compileer de regels uit `/etc/audit/rules.d/` en laad ze direct in de kernel (wijzigt actieve auditregels):

```bash change admin
sudo augenrules --load
sudo auditctl -l
```

> [!LET OP] De optie `-e 2` (vaak in een laatste bestand `/etc/audit/rules.d/99-finalize.rules`) vergrendelt de auditregels tot de volgende herstart (*immutable mode*). Voeg `-e 2` pas toe nadat je alle regels uitgebreid hebt getest, want daarna kun je geen enkele regel meer aanpassen zonder de server te herstarten.

> [!INFO] Op veel Linux-distributies weigert `systemctl restart auditd` bewust de herstart vanwege `RefuseManualStop=yes` in de service-unit. Voor nieuwe regels gebruik je `sudo augenrules --load`; als een volledige herstart van de daemon nodig is na een wijziging in `auditd.conf`, gebruik je `sudo service auditd restart`.

## Logs doorzoeken met ausearch en aureport

Alle gebeurtenissen van vandaag zoeken op een specifieke sleutel, met `-i` om tijdstempels en numerieke UID's naar leesbare tekst te vertalen (alleen lezen):

```bash safe admin
sudo ausearch -k sshd_config -ts today -i
sudo ausearch -k identity -ts recent -i
sudo ausearch -k root_commands -ts today -i
```

Samenvattende overzichten maken met `aureport` (alleen lezen):

```bash safe admin
sudo aureport --summary
sudo aureport -f --summary
sudo aureport -au --failed
```

## Voorbeelduitvoer

Voorbeelduitvoer van `sudo ausearch -k sshd_config -ts today -i` op fictieve server `srv-web01` nadat gebruiker `beheerder` met `sudo` de SSH-configuratie bewerkte:

```text output
----
type=PROCTITLE msg=audit(01-12-2026 10:14:08.412:589) : proctitle=nano /etc/ssh/sshd_config
type=PATH msg=audit(01-12-2026 10:14:08.412:589) : item=0 name=/etc/ssh/sshd_config inode=131482 dev=fd:00 mode=file,600 ouid=root ogid=root nametype=NORMAL
type=CWD msg=audit(01-12-2026 10:14:08.412:589) : cwd=/home/beheerder
type=SYSCALL msg=audit(01-12-2026 10:14:08.412:589) : arch=x86_64 syscall=openat success=yes exit=3 auid=beheerder uid=root gid=root euid=root comm=nano exe=/usr/bin/nano key=sshd_config
```

Let vooral op het verschil tussen `uid=root` en `auid=beheerder`: ook al voerde de gebruiker het commando uit via `sudo` als `root`, dankzij `auid` blijft precies aantoonbaar welk oorspronkelijk account de wijziging maakte.

## Veelvoorkomende fouten

- **Handmatig `/etc/audit/audit.rules` bewerken.** Zodra `augenrules --load` of een herstart draait, worden je handmatige aanpassingen overschreven door de bestanden in `/etc/audit/rules.d/`.
- **Alleen tijdelijke regels testen met `auditctl` en vergeten ze op te slaan.** Na een reboot zijn losse `auditctl`-regels verdwenen.
- **Te brede auditregels schrijven.** Een watch op een drukke map zoals `/var` of `-p r` op veelgelezen bestanden genereert gigantische hoeveelheden logregels, vult `/var/log/audit` razendsnel en kan bij `disk_full_action = halt` of `single` in `auditd.conf` zelfs de server stopzetten.
- **`auid!=4294967295` vergeten bij `execve`-regels.** Zonder dit filter worden ook talloze systeemdaemons en cron-achtergrondprocessen gelogd, wat veel ruis oplevert.
- **Alleen lokaal loggen zonder doorsturen naar een SIEM.** Een aanvaller met `root`-rechten kan lokale logbestanden achteraf proberen te wissen als ze niet realtime worden doorgestuurd.

## Controle achteraf

1. Controleer met `sudo auditctl -l` dat alle regels uit `/etc/audit/rules.d/50-beheer.rules` daadwerkelijk actief zijn.
2. Controleer met `sudo auditctl -s` dat `enabled` op `1` (of `2`) staat en dat `lost` op `0` blijft.
3. Voer een onschadelijke test uit (bijvoorbeeld een eigen testregel op `/tmp/audit-test.txt` bekijken na `touch`) en controleer met `sudo ausearch -k <sleutel> -i` of de gebeurtenis zichtbaar verschijnt met de juiste `auid`.
4. Controleer schijfruimte en logrotatie met `df -h /var/log/audit` en controleer `max_log_file`, `num_logs` en `space_left_action` in `/etc/audit/auditd.conf`.

---
id: backup-testen-hersteltest-draaiboek
title: Back-ups testen: praktisch draaiboek voor hersteltesten (restore test)
category: security
subcategory: Continuiteit en back-up
description: Gestructureerd draaiboek om periodiek hersteltesten veilig uit te voeren in een geïsoleerde omgeving, met vier testniveaus, verificatiecommando's, RTO/RPO-meting en een vastlegsjabloon.
kind: procedure
platform: Windows Server, Linux, Hyper-V/VMware/Proxmox (platformonafhankelijk)
difficulty: gemiddeld
tech: [Back-up, Restore, RTO/RPO, PowerShell, Bash, SQL]
tags: [backup testen, back-up testen, hersteltest, restore test, draaiboek, rto, rpo, disaster recovery, continuiteit, verificatie, integriteit, sha256, checksum, geisoleerd vlan, sandbox, bare metal, database restore, ransomware, audit, bewijslast]
wp: [B1-K2-W2, B1-K3-W2, P2-K1-W1, P2-K2-W1]
related: [backup-herstelprocedure, back-ups-beschermen-tegen-ransomware, disaster-recovery-plan-bcp-sjabloon, windows-server-backup-wbadmin, sql-backup-restore, postgresql-back-up-pg-dump-restore]
rights: Beheerrechten op back-upomgeving en geïsoleerde testomgeving (Administrator/root); nooit schrijfrechten richting productie tijdens de test
status: practice
errorcodes: []
source: NIST SP 800-34 Rev. 1 - Contingency Planning Guide for Federal Information Systems | https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final | official | niet live gecontroleerd (2026-12)
source: NCSC - Ransomware en back-ups | https://www.ncsc.nl/onderwerpen/ransomware | official | niet live gecontroleerd (2026-12)
---
## Doel

Een groen vinkje in het back-updashboard betekent alleen dat de back-uptaak zonder foutmelding is geëindigd — het bewijst **niet** dat de bestanden leesbaar zijn, dat de database consistent is, dat je over de juiste encryptiesleutel beschikt of dat het herstel binnen de afgesproken hersteltijd (**RTO**) lukt. Met dit draaiboek voer je periodieke hersteltesten (*restore tests*) veilig, herhaalbaar en aantoonbaar uit zonder de productieomgeving in gevaar te brengen.

## Vier niveaus van hersteltesten

Niet elke test hoeft direct een volledige uitwijktest te zijn. Combineer lichte, frequente controles met periodieke volledige scenario's:

| Niveau | Type test | Richtlijn frequentie | Wat test je? |
| --- | --- | --- | --- |
| **1** | Integriteits- en cataloguscontrole | Wekelijks (liefst automatisch) | Checksums (`SHA-256`), archiefstructuur (`tar -t`), database-header/verificatie (`RESTORE VERIFYONLY`) |
| **2** | Bestands- en mapherstel (steekproef) | Maandelijks | Willekeurige bestanden/mappen terugzetten naar een tijdelijke map en inhoudelijk openen/vergelijken |
| **3** | Applicatie- en databaseherstel | Per kwartaal | Database én applicatieserver terugzetten in een geïsoleerd test-VLAN en functioneel testen met een testaccount |
| **4** | Volledig DR- / ransomware-scenario | Halfjaarlijks of jaarlijks | Complete keten (AD/DNS, fileserver, DB) herstellen vanaf een **offsite of immutable kopie**, inclusief offline opgeslagen encryptiesleutels |

## Voorbereiding en netwerkisolatie (verplicht)

Voordat je een server, VM of database herstelt, moet de testomgeving strikt gescheiden zijn van productie:

- Gebruik een **geïsoleerd test-VLAN** of een **Private Virtual Switch** (Hyper-V / VMware / Proxmox) zonder router of gateway naar het productienetwerk.
- **Geen uitgaand mail- of API-verkeer**: een herstelde applicatie- of mailserver mag geen echte facturen, herinneringen of meldingen opnieuw naar klanten sturen.
- Verzamel vooraf de normen: afgesproken **RTO** (maximale hersteltijd), **RPO** (maximaal dataverlies), exacte tijdstempel van het te testen herstelpunt en de offline opgeslagen decryptiesleutel.

> [!GEVAAR] Sluit een herstelde Domain Controller, DHCP-server of productieserver **nooit** aan op het productienetwerk. Dit veroorzaakt direct IP-adresconflicten, dubbele DNS-registraties en bij Active Directory ernstige replicatieschade (USN rollback).

## Stapsgewijs draaiboek voor een hersteltest

1. **Scope en succescriteria vastleggen**: bepaal vooraf welk systeem, welk herstelpunt (bijv. van gisteravond of van de offsite kopie) en welke 3 tot 5 concrete controles moeten slagen.
2. **Testomgeving voorbereiden**: controleer vrije schijfruimte op de testhost en verifieer dat de netwerkadapter van de test-VM op de geïsoleerde switch staat (of volledig is losgekoppeld).
3. **Starttijd vastleggen**: noteer de exacte starttijd op het moment dat het herstelproces begint (inclusief het ophalen van data vanaf offsite/cloudopslag en het opzoeken van de encryptiesleutel).
4. **Herstel uitvoeren naar alternatieve locatie**: herstel bestanden naar een aparte map (bijv. `/tmp/restore-test` of `C:\Temp\RestoreTest`) of herstel de VM onder een duidelijke naam zoals `TEST-RESTORE-SRV-FS01`.
5. **Technische én functionele verificatie**:
   - Controleer integriteit (checksums, geen corrupte archieven of databasefouten).
   - Start de dienst/applicatie en controleer of een bekende recente wijziging aanwezig is (**RPO-check**).
   - Beslismoment: **Slaagt het herstel niet of is data corrupt?** Stop niet stilzwijgend; maak direct een incident/probleemticket aan met hoge prioriteit, onderzoek de back-upjob en herhaal de test zodra de oorzaak is opgelost.
6. **Eindtijd meten en vergelijken met RTO**: bereken de totale duur (`eindtijd - starttijd`). Overschrijdt de gemeten tijd de afgesproken RTO, leg dan vast waar de vertraging zat (bijv. downloadsnelheid, schijf-I/O of ontbrekende documentatie) en stel een verbetervoorstel op.
7. **Veilig opruimen en rapporteren**: verwijder alle tijdelijke herstelbestanden en test-VM's direct na afloop en archiveer het ingevulde testverslag als auditbewijs.

## Praktische verificatiecommando's

### Linux: archiefintegriteit, checksum en herstel naar aparte testmap

Inhoud van een `.tar.gz`-back-up verifiëren en opgeslagen SHA-256-hash controleren zonder iets uit te pakken (alleen lezen):

```bash safe
sha256sum -c /srv/backup/etc-2026-12-01.tar.gz.sha256
tar -tzf /srv/backup/etc-2026-12-01.tar.gz > /dev/null && echo "Archief leesbaar"
```

Steekproef herstellen naar een geïsoleerde testmap en vergelijken met een bekende bronmap (maakt tijdelijke testbestanden aan):

```bash change
mkdir -p /tmp/restore-test
tar -xzf /srv/backup/etc-2026-12-01.tar.gz -C /tmp/restore-test
ls -la /tmp/restore-test/etc | head -n 15
```

Testmap na verificatie direct opruimen (destructief voor de tijdelijke testmap; controleer het pad):

```bash danger
rm -rf /tmp/restore-test
```

### Windows PowerShell: herstelduur meten en bestandshash vergelijken

Herstelde bestanden controleren op integriteit via `Get-FileHash` en de herstelduur vastleggen (alleen lezen):

```powershell safe
$bronHash = "8B1A9953C4611296A827ABF8C47804D7A1D2C3B4E5F60718293A4B5C6D7E8F90"
$herstelPad = "C:\Temp\RestoreTest\Financien\Jaaroverzicht-2026.xlsx"

$resultaat = Get-FileHash -Path $herstelPad -Algorithm SHA256
[PSCustomObject]@{
    Bestand   = $herstelPad
    HashMatch = ($resultaat.Hash -eq $bronHash)
    Hash      = $resultaat.Hash
}
```

### Databases: snelle back-upverificatie (SQL Server en PostgreSQL)

In SQL Server controleren of een `.bak`-bestand compleet en leesbaar is zonder een database te overschrijven (alleen lezen):

```sql safe admin
RESTORE HEADERONLY FROM DISK = N'D:\Backup\AppDB_20261201.bak';
RESTORE VERIFYONLY FROM DISK = N'D:\Backup\AppDB_20261201.bak';
```

In PostgreSQL controleren of een custom-format dump (`pg_dump -Fc`) een geldige inhoudsopgave bevat (alleen lezen):

```bash safe
pg_restore --list /srv/backup/appdb-2026-12-01.dump | head -n 20
```

> [!LET OP] `RESTORE VERIFYONLY` en `pg_restore --list` controleren de leesbaarheid en basisstructuur van het back-upbestand, maar testen niet of alle tabellen en applicatiekoppelingen inhoudelijk kloppen. Voer voor kritieke databases daarom per kwartaal een echte restore uit op een geïsoleerde testserver (Niveau 3).

## Voorbeelduitvoer

Voorbeeld van technische verificatie én een compact ingevuld hersteltestverslag voor fictieve server `SRV-FS01.contoso.local`:

```text output
$ sha256sum -c /srv/backup/fs01-2026-12-01.tar.gz.sha256
/srv/backup/fs01-2026-12-01.tar.gz: OK

SQL Server:
The backup set on file 1 is valid.

=== HERSTELTESTVERSLAG ===
Datum test          : 01-12-2026
Uitvoerder          : J. de Vries (IT-beheer)
Doelsysteem         : SRV-FS01.contoso.local (Niveau 3 - VM + bestanden)
Getest herstelpunt  : 30-11-2026 23:00 (Immutable offsite repository)
Testomgeving        : Hyper-V Private Switch "VLAN-ISOLATED-TEST"
Starttijd / Eindtijd: 09:05 / 10:18 (Gemeten RTO: 1 uur 13 min | Norm RTO: 2 uur -> VOLDOET)
RPO-controle        : Testbestand van 30-11-2026 22:40 aanwezig en hash identiek -> VOLDOET
Bevindingen         : Geen fouten; decryptiesleutel uit fysieke kluis werkte direct.
Opruiming           : TEST-RESTORE-SRV-FS01 en C:\Temp\RestoreTest verwijderd op 01-12-2026 10:30.
Eindoordeel         : GESLAAGD
```

## Veelvoorkomende fouten

- **Alleen testen vanaf de snelle lokale schijf, nooit vanaf de offsite/immutable kopie.** Bij een echte brand of ransomware-aanval moet je mogelijk juist vanaf de trage cloud- of tape-kopie herstellen; de RTO is dan vaak vele malen langer.
- **Alleen kijken of een herstelde VM opstart.** Een VM kan netjes het Windows- of Linux-inlogscherm tonen terwijl de SQL-database of het bestandssysteem intern beschadigd is. Open en verifieer altijd echte data.
- **Geen rekening houden met opstartvolgorde en afhankelijkheden.** Als een applicatieserver wordt hersteld maar DNS, Active Directory of een certificaat ontbreekt, faalt de applicatie alsnog.
- **Testdata na afloop laten staan.** Een vergeten `/tmp/restore-test`-map of een achtergebleven test-VM met kopieën van HR- of klantgegevens vormt een serieus datalekrisico onder de AVG.
- **De hersteltijd te rooskleurig meten.** Reken niet alleen de overdrachtstijd van de bestanden, maar ook het klaarmaken van de server, ophalen van sleutels, opstarten en de functionele controle.

## Controle achteraf

1. Controleer of alle tijdelijke herstelmappen, databasekopieën en test-VM's volledig zijn verwijderd en geen schijfruimte meer innemen.
2. Vergelijk de gemeten RTO en RPO met de afspraken in het back-up- of continuïteitsbeleid en maak bij overschrijding direct een verbeterpunt/RFC aan.
3. Sla het ingevulde hersteltestverslag op in de beheerdocumentatie (nodig voor ISO 27001, audits en beheeroverdracht) en plan direct de datum voor de volgende kwartaaltest in.
