---
id: drive-by-malvertising-nepdownloadsites
title: Drive-by-downloads, malvertising en nepdownloadsites herkennen
category: security
subcategory: dreigingen
description: Herken hoe besmette websites en valse advertenties voor beheertools tot infecties leiden en hoe je dat voorkomt.
kind: concept
platform: Windows
difficulty: beginner
tech: [Windows, winget, Defender]
tags: [malvertising, drive-by-download, nepsite, infostealer, downloads]
wp: [B1-K1-W3, P2-K2-W1]
status: general
source: NCSC-NL | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheerders zoeken vaak snel naar tools als een SSH-client of scanner. Aanvallers spelen daarop in met nagemaakte downloadpagina's. Een beheerder die zo'n bestand start, geeft malware meteen veel rechten.

## Drie aanvalsroutes

| Route | Werking | Signaal |
| :--- | :--- | :--- |
| Drive-by-download | Een gehackte website misbruikt een lek in browser of plug-in, of start ongevraagd een download | Bestand in Downloads dat je niet zelf koos |
| Malvertising | Een betaalde advertentie, ook bovenaan zoekresultaten, leidt naar malware | Label "Gesponsord", domein wijkt net af |
| Nepdownloadsite | Kopie van de echte productpagina met een aangepast installatieprogramma | Vreemd domein, ZIP of ISO met wachtwoord |

Let ook op nep-CAPTCHA's of "reparatie"-instructies die vragen een commando in Uitvoeren of PowerShell te plakken. Een echte website vraagt dat nooit om je te controleren.

## Veilig software ophalen

Gebruik bij voorkeur een interne softwarecatalogus of een pakketbeheerder, en controleer de uitgever.

```powershell
winget show --id PuTTY.PuTTY -e
winget install --id PuTTY.PuTTY -e
```

Download je toch handmatig, controleer het bestand dan vóór het starten:

```powershell
$bestand = "$env:USERPROFILE\Downloads\setup.exe"
Get-AuthenticodeSignature $bestand | Format-List Status, SignerCertificate
Get-FileHash $bestand -Algorithm SHA256
```

Een geldige handtekening zegt alleen wie ondertekende. Kijk of de naam bij de echte maker hoort en vergelijk de hash met de waarde op de officiële site.

## Maatregelen

- Zet officiële leverancierspagina's in de bladwijzers en sla advertenties over.
- Werk dagelijks zonder lokale beheerrechten.
- Houd browsers bijgewerkt en laat SmartScreen aan staan.
- Gebruik DNS-filtering en een goedgekeurde lijst met extensies.
- Overweeg toepassingsbeheer (App Control for Business of AppLocker).

## Bij een vermoedelijke besmetting

1. Koppel het apparaat los van het netwerk, maar zet het niet zomaar uit.
2. Meld het volgens de incidentprocedure.
3. Bekijk detecties met `Get-MpThreatDetection`.
4. Wijzig wachtwoorden en trek sessies in vanaf een schoon apparaat, want infostealers stelen ook cookies.

## Controle achteraf

- Bron en handtekening van geïnstalleerde tools zijn vastgelegd.
- Gebruikers weten waar ze software aanvragen.
- Het apparaat is hersteld of opnieuw ingericht en de accounts zijn gecontroleerd op vreemde aanmeldingen.

---
id: subdomain-takeover-dangling-dns
title: Subdomain takeover door verweesde DNS-records voorkomen
category: security
subcategory: web- en applicatiebeveiliging
description: Spoor DNS-records op die naar opgeheven clouddiensten wijzen en ruim ze op voordat een aanvaller ze overneemt.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [DNS, Cloud]
tags: [subdomain takeover, dangling dns, cname, dns opschonen, cloud]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: OWASP | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een record als `actie.example.com CNAME example-actie.clouddienst.example` blijft bestaan nadat de dienst is opgezegd. Kan iemand anders bij die aanbieder dezelfde naam registreren, dan draait zijn inhoud op jouw subdomein, vaak met een geldig certificaat. Dat is bruikbaar voor phishing en soms voor het onderscheppen van cookies die voor het hele domein gelden.

## Inventariseren

Exporteer de zone bij je DNS-provider en markeer alle records die naar externe partijen wijzen: CNAME, maar ook A, AAAA, MX en NS.

```bash
dig +short CNAME actie.example.com
```

```powershell
Resolve-DnsName actie.example.com -Type CNAME
```

## Verweesde doelen opsporen

Zet de te controleren namen in `hosts.txt`, één per regel.

```bash
while read -r host; do
  doel=$(dig +short CNAME "$host")
  [ -z "$doel" ] && continue
  status=$(dig "$doel" A +noall +comments | grep -o 'status: [A-Z]*')
  echo "$host -> $doel ($status)"
done < hosts.txt
```

| Uitkomst | Betekenis |
| :--- | :--- |
| `status: NXDOMAIN` | Doel bestaat niet: direct onderzoeken |
| `status: NOERROR`, foutpagina "niet gevonden" | Mogelijk niet geclaimd bij de aanbieder |
| A-record naar teruggegeven cloud-IP | Adres kan nu van een andere klant zijn |

Een NXDOMAIN betekent niet altijd dat overname mogelijk is, en NOERROR sluit het niet uit. Controleer per record in de eigen cloudportal of de dienst nog van jullie is.

## Opschonen

1. Verwijder of corrigeer het DNS-record.
2. Controleer of er certificaten voor het subdomein zijn uitgegeven die je niet kent (Certificate Transparency).
3. Gebruik domeinverificatie als de aanbieder dat biedt, zodat anderen je naam niet kunnen koppelen.

## Voorkomen in het proces

- Bij uitfaseren: eerst het DNS-record weg, wachten tot de TTL is verlopen, dan pas de dienst opheffen.
- Leg per record een eigenaar en doel vast.
- Vermijd wildcard-records naar externe platforms.
- Gebruik waar mogelijk records die aan de resource gekoppeld zijn, zoals alias-records in Azure DNS.

## Controle achteraf

- Geen record wijst naar een niet-bestaand of onbekend doel.
- De controle staat periodiek ingepland.
- De uitfaseerprocedure bevat een DNS-stap.

---
id: domeinnaam-kaping-registrar-lock
title: Domeinnaam beschermen tegen kaping: registrar-lock, MFA en transfercodes
category: security
subcategory: web- en applicatiebeveiliging
description: Bescherm je domein en DNS-beheer met registrar-lock, sterke aanmelding en zorgvuldig beheer van verhuiscodes.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [DNS, DNSSEC]
tags: [domeinkaping, registrar lock, mfa, transfercode, dns-beheer]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: SIDN | https://www.sidn.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wie je account bij de registrar overneemt, kan nameservers wijzigen. Daarmee verlegt hij website en e-mail, ontvangt hij wachtwoordherstelmails en kan hij certificaten aanvragen. Het domein verdient daarom dezelfde bescherming als een beheeraccount.

## Maatregelen bij de registrar

| Maatregel | Beschermt tegen |
| :--- | :--- |
| MFA, bij voorkeur FIDO2 of passkey | Gestolen of geraden wachtwoord |
| Registrar-lock (transferblokkade) | Ongewenste verhuizing |
| Registry lock, indien aangeboden | Wijzigingen via een gekaapt registraraccount |
| Persoonlijke accounts per beheerder | Niet-herleidbare acties |
| Automatisch verlengen en geldige betaalmethode | Verlopen domein |

Gebruik als herstel- en contactadres niet alleen een mailbox op hetzelfde domein. Bij een kaping bereik je die niet meer.

## Verhuiscodes

Een verhuiscode (EPP- of auth-code, bij .nl vaak token genoemd) geeft recht om het domein te verhuizen.

- Vraag de code pas op als je echt verhuist.
- Deel hem nooit via chat of ticket in leesbare vorm.
- Is hij uitgelekt of niet gebruikt, laat dan een nieuwe maken.

## Huidige situatie vastleggen

```bash
whois example.com
dig +short NS example.com
dig +short MX example.com
dig +short DS example.com
```

Zoek in de WHOIS-uitvoer naar `clientTransferProhibited` (registrar-lock). Statussen die met `server` beginnen zijn door de registry gezet. Niet elk landendomein toont deze statussen; controleer dan in het registrarportaal. Een lege DS-uitvoer betekent dat DNSSEC niet actief is voor de zone.

DNSSEC beschermt tegen vervalste DNS-antwoorden, maar niet tegen iemand die in jouw beheeraccount wijzigingen doet.

## Bewaken

- Vergelijk NS-, MX- en DS-records periodiek met de vastgelegde waarden.
- Laat meldingen van de registrar bij een gedeelde, bewaakte mailbox aankomen.
- Spreek af wie je belt bij vermoeden van kaping, met het nummer buiten het eigen domein bewaard.

## Controle achteraf

- MFA staat aan op registrar en DNS-provider.
- De transferblokkade is zichtbaar.
- Vertrokken beheerders hebben geen toegang meer.
- Verlengdatum en contactgegevens kloppen.

---
id: path-traversal-bestandsinclusie
title: Path traversal en file inclusion voorkomen in webapplicaties
category: security
subcategory: web- en applicatiebeveiliging
description: Voorkom dat gebruikersinvoer met ../-paden of bestandsinclusie serverbestanden blootlegt of code uitvoert.
kind: reference
platform: Linux
difficulty: gemiddeld
tech: [Python, PHP, Nginx]
tags: [path traversal, lfi, rfi, file inclusion, invoervalidatie]
wp: [B1-K1-W2, P2-K2-W1]
status: general
source: OWASP | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij path traversal bouwt een applicatie een bestandspad uit invoer, zodat `../../etc/passwd` buiten de bedoelde map uitkomt. Bij file inclusion wordt zo'n bestand ook nog als code verwerkt, lokaal (LFI) of van een andere server (RFI).

## Testen op je eigen testomgeving

```bash
curl -i "http://localhost:8080/download?file=../../../../etc/passwd"
curl -i "http://localhost:8080/download?file=..%2F..%2F..%2F..%2Fetc%2Fpasswd"
```

Verwacht een 400 of 404, nooit de inhoud van het bestand.

## Veilige afhandeling

Beste keuze: laat de gebruiker geen pad kiezen, maar een ID dat je in de database aan een bestand koppelt. Moet het toch op naam, controleer dan het volledig uitgewerkte pad (Python 3.9 of nieuwer):

```python
from pathlib import Path

BASIS = Path("/srv/app/documenten").resolve()

def veilig_pad(naam: str) -> Path:
    doel = (BASIS / naam).resolve()
    if not doel.is_relative_to(BASIS):
        raise ValueError("pad buiten basismap")
    return doel
```

Alleen `../` wegfilteren is onvoldoende: gecodeerde vormen, absolute paden en dubbele reeksen glippen erdoor.

## Inclusie in PHP

Gebruik nooit invoer rechtstreeks in `include`. Werk met een vaste lijst:

```php
$paginas = ['start' => 'start.php', 'contact' => 'contact.php'];
$keuze = $_GET['pagina'] ?? 'start';
if (!is_string($keuze) || !isset($paginas[$keuze])) {
    http_response_code(404);
    exit;
}
include __DIR__ . '/paginas/' . $paginas[$keuze];
```

Zet in `php.ini` `allow_url_include = Off` en beperk bereik eventueel met `open_basedir`.

## Serverconfiguratie

In Nginx kan `location /static { alias /srv/app/static/; }` toegang geven tot de bovenliggende map via `/static../`. Gebruik aan beide kanten een slash:

```text
location /static/ {
    alias /srv/app/static/;
}
```

Laat de applicatie draaien onder een eigen account met alleen leesrechten op wat nodig is.

## Controle achteraf

- De testverzoeken geven geen bestandsinhoud.
- Geldige downloads werken nog.
- Geheimen staan buiten de webroot en zijn niet leesbaar voor andere accounts.
- Pogingen met `..` zijn terug te vinden in de logs.

---
id: open-redirect-kwetsbaarheid
title: Open redirects: risico voor phishing en hoe je ze voorkomt
category: security
subcategory: web- en applicatiebeveiliging
description: Beperk doorstuurparameters tot vertrouwde bestemmingen zodat je domein niet als springplank voor phishing dient.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [Webapplicaties, Python, OAuth]
tags: [open redirect, phishing, allowlist, doorsturen, oauth]
wp: [B1-K1-W2, P2-K2-W1]
status: general
source: OWASP | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een link als `https://portaal.example.com/login?next=https://kwaad.example` begint met een vertrouwd domein. Stuurt de applicatie de gebruiker zonder controle door, dan komt die na het inloggen op een namaakpagina die om de gegevens "opnieuw" vraagt. Mailfilters en gebruikers beoordelen vooral het eerste domein.

## Veelgebruikte omzeilingen

| Waarde | Waarom een simpele controle faalt |
| :--- | :--- |
| `//kwaad.example` | Begint met `/`, maar is een andere host |
| `/\kwaad.example` | Browsers lezen `\` vaak als `/` |
| `https://portaal.example.com.kwaad.example` | Voorvoegselcontrole klopt, domein niet |
| `https://portaal.example.com@kwaad.example` | Deel vóór `@` is een gebruikersnaam |

## Oplossingen in volgorde van voorkeur

1. Geen doel uit de aanvraag, maar altijd een vaste pagina.
2. Een sleutel die je zelf vertaalt, bijvoorbeeld `next=facturen`.
3. Alleen relatieve paden accepteren.
4. Voor externe doelen: vergelijk schema en hostnaam exact met een allowlist.

```python
from urllib.parse import urlsplit

def veilig_doel(waarde: str) -> str:
    if not waarde.startswith("/") or waarde.startswith("//"):
        return "/"
    if "\\" in waarde or any(ord(c) < 32 for c in waarde):
        return "/"
    deel = urlsplit(waarde)
    if deel.scheme or deel.netloc:
        return "/"
    return waarde
```

Bij OAuth en OpenID Connect registreer je volledige redirect-URI's en laat je de identityprovider ze exact vergelijken, zonder wildcards.

## Testen

Test op je eigen applicatie het endpoint dat doorstuurt:

```bash
curl -sI "http://localhost:8080/uitloggen?next=//kwaad.example" | grep -i '^location'
```

Controleer ook de inlogstroom in de browser, omdat doorsturen daar pas na authenticatie gebeurt. Let daarnaast op redirects in JavaScript, zoals `location.href` met een waarde uit de URL.

## Controle achteraf

- Alle varianten uit de tabel eindigen op een eigen pagina.
- Legitieme interne doorverwijzingen werken nog.
- Een automatische test bewaakt de functie.
- In access-logs zie je geen onverklaarde externe waarden in parameters als `next`, `url` of `return`.

---
id: casus-diginotar-certificaatautoriteit
title: Casus DigiNotar: de inbraak bij een Nederlandse certificaatautoriteit
category: security
subcategory: casussen
description: Wat er in 2011 bij DigiNotar gebeurde, wat dat betekende voor het vertrouwen in PKI en welke beheerlessen eruit volgen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [PKI, TLS, Certificaten]
tags: [diginotar, certificaatautoriteit, pki, casus, certificate transparency]
wp: [P2-K1-W1, P2-K2-W1]
status: general
source: Onderzoeksraad voor Veiligheid | https://onderzoeksraad.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

DigiNotar was een certificaatautoriteit uit Beverwijk die ook certificaten uitgaf binnen PKIoverheid. De casus laat zien dat één gehackte CA het vertrouwen voor het hele web kan raken.

## Verloop

| Wanneer (2011) | Gebeurtenis |
| :--- | :--- |
| Juni en juli | Aanvaller dringt binnen en geeft valse certificaten uit |
| 19 juli | DigiNotar merkt de inbraak op, maar meldt die niet publiek |
| Eind augustus | Een vals certificaat voor `*.google.com` wordt in Iran ontdekt via een browserwaarschuwing |
| Begin september | De Nederlandse overheid zegt het vertrouwen op en neemt het operationele beheer over |
| 20 september | DigiNotar wordt failliet verklaard |

Onderzoek door Fox-IT (Operation Black Tulip) vond ruim 500 valse certificaten. Controleverzoeken wezen op ongeveer 300.000 gebruikers, vooral uit Iran, van wie het verkeer kon worden afgeluisterd.

## Wat ging er mis

- Zwakke scheiding tussen netwerkzones, waardoor CA-servers bereikbaar waren.
- Verouderde, niet gepatchte software op publieke webservers.
- CA-servers in één Windows-domein, met te zwakke beheerbeveiliging.
- Geen goede antivirus en logging die de aanvaller kon aanpassen.
- Wekenlang geen openheid richting klanten en browsermakers.

## Gevolgen

Browser- en besturingssysteemmakers verwijderden het vertrouwen in de DigiNotar-roots. Daardoor werkten ook legitieme certificaten niet meer en moesten overheidsdiensten in korte tijd overstappen. De casus versnelde de invoering van Certificate Transparency.

## Lessen voor beheer

1. Houd cruciale systemen gescheiden en beheer ze vanaf aparte werkplekken.
2. Schrijf logs weg naar een omgeving die de beheerder van de bron niet kan wijzigen.
3. Weet welke certificaten je hebt en van welke CA, zodat je snel kunt vervangen.
4. Bewaak Certificate Transparency-logs voor je domeinen.
5. Meld incidenten op tijd.

Bekijk de uitgever van een eigen certificaat:

```bash
openssl s_client -connect www.example.com:443 -servername www.example.com </dev/null 2>/dev/null \
  | openssl x509 -noout -issuer -subject -dates
```

CAA-records beperken welke CA mag uitgeven, maar een gehackte CA kan die controle negeren. Daarom blijft bewaking nodig.

## Controle achteraf

- Er is een actueel certificaatoverzicht met uitgever en vervaldatum.
- Vervangen door een andere CA is beschreven en geoefend.
- Je kunt uitleggen waarom intrekking alleen niet altijd voldoende is.

---
id: wachtwoordherstel-flow-webapplicatie
title: Een veilige wachtwoordherstel-flow voor webapplicaties ontwerpen
category: security
subcategory: web- en applicatiebeveiliging
description: Ontwerp wachtwoord-vergeten met onvoorspelbare, kortlevende en eenmalige tokens en duidelijke meldingen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Webapplicaties, Python, SQL]
tags: [wachtwoordherstel, resettoken, accountovername, authenticatie, rate limiting]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: OWASP | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De herstelfunctie is een tweede ingang tot elk account. Is die zwakker dan het inloggen, dan kiest een aanvaller deze route.

## Stap 1: aanvraag

- Toon altijd dezelfde melding, bijvoorbeeld "Als dit adres bekend is, ontvang je een e-mail".
- Houd de responstijd vergelijkbaar door de mail via een wachtrij te versturen.
- Beperk aanvragen per account en per IP-adres.
- Verander nog niets aan het account.

## Stap 2: token

```python
import hashlib
import secrets

token = secrets.token_urlsafe(32)
token_hash = hashlib.sha256(token.encode()).hexdigest()
```

Mail het token, sla alleen de hash op, met gebruiker en vervaltijd. Kies een korte geldigheid, bijvoorbeeld 30 minuten. Een nieuwe aanvraag maakt eerdere tokens ongeldig.

Bouw de link met een vaste basis-URL uit de configuratie, niet uit de `Host`-header van de aanvraag.

## Stap 3: gebruiken

Verbruik het token in één bewerking, zodat twee gelijktijdige verzoeken niet allebei slagen:

```sql
UPDATE password_reset_tokens
SET used_at = CURRENT_TIMESTAMP
WHERE token_hash = :token_hash
  AND used_at IS NULL
  AND expires_at > CURRENT_TIMESTAMP;
```

Alleen bij precies één gewijzigde rij mag het wachtwoord worden aangepast, in dezelfde transactie. Doe dit bij het versturen van het formulier, niet bij het openen van de link, want mailscanners openen links soms vooraf.

## Stap 4: afronden

- Pas het wachtwoordbeleid toe en hash met Argon2id of bcrypt.
- Beëindig bestaande sessies en refresh tokens.
- Log niet automatisch in en schakel MFA niet uit.
- Stuur een melding dat het wachtwoord is gewijzigd, met wat te doen als de gebruiker dit niet was.
- Zet `Referrer-Policy: no-referrer` op de resetpagina en houd tokens uit logs en analytics.

## Controle achteraf

| Test | Verwacht |
| :--- | :--- |
| Onbekend adres | Zelfde melding |
| Token tweemaal gebruiken | Tweede keer geweigerd |
| Verlopen of oud token | Geweigerd |
| Oude sessie na reset | Uitgelogd |
| Veel aanvragen achter elkaar | Afgeremd |

---
id: derdepartij-applicaties-patchen
title: Applicaties van derden patchen: browsers, PDF-lezers en runtimes
category: security
subcategory: kwetsbaarheidsbeheer
description: Inventariseer en actualiseer software die buiten Windows Update en de standaard pakketbeheerder valt.
kind: procedure
platform: Windows en Linux
difficulty: gemiddeld
tech: [winget, PowerShell, Linux]
tags: [patchmanagement, third-party, browsers, runtimes, inventarisatie]
wp: [B1-K1-W3, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Browsers, PDF-lezers, archiveringsprogramma's en runtimes verwerken onvertrouwde bestanden en zijn daarom een geliefd doel. Windows Update dekt het grootste deel hiervan niet.

## Stap 1: inventariseren op Windows

```powershell
$paden = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*',
         'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*',
         'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*'
Get-ItemProperty $paden -ErrorAction SilentlyContinue |
  Where-Object DisplayName |
  Select-Object DisplayName, DisplayVersion, Publisher |
  Sort-Object DisplayName |
  Export-Csv .\software.csv -NoTypeInformation
```

`HKCU` toont alleen installaties van de huidige gebruiker. Portable programma's vind je hier niet.

```powershell
winget upgrade
dotnet --list-runtimes
java -version
```

`dotnet` en `java` werken alleen als ze in het pad staan; meerdere versies naast elkaar komen vaak voor.

## Stap 2: inventariseren op Linux

```bash
apt list --upgradable
snap refresh --list
flatpak remote-ls --updates
pip list --outdated
npm outdated -g
```

Handmatig uitgepakte software in `/opt` of `/usr/local` houd je apart bij.

## Stap 3: bijwerken

| Soort | Aanpak |
| :--- | :--- |
| Browsers | Automatisch bijwerken en herstart afdwingen via beleid |
| PDF-lezers, tools | Centraal uitrollen, bijvoorbeeld via Intune |
| Runtimes | Eerst testen met de afhankelijke applicatie |
| Niet meer ondersteund | Vervangen of verwijderen |

```powershell
winget upgrade --id 7zip.7zip -e
```

Gebruik `winget upgrade --all` niet ongetest op productiesystemen: ook versies waar een applicatie van afhangt, worden meegenomen.

## Stap 4: prioriteren

Werk eerst bij wat actief wordt misbruikt (CISA KEV), daarna op ernst en blootstelling. Leg per product een eigenaar en termijn vast. Onbekende of ongebruikte software verwijderen is vaak de snelste winst.

## Controle achteraf

- Draai de inventarisatie opnieuw en vergelijk versienummers.
- Controleer dat browsers na de update herstart zijn.
- Test de bedrijfsapplicaties die van een runtime afhangen.
- Apparaten die lang offline waren, staan op de opvolglijst.

---
id: informatielekken-foutmeldingen-directory-listing
title: Informatielekken via foutmeldingen, stacktraces en directory listing voorkomen
category: security
subcategory: web- en applicatiebeveiliging
description: Zet technische details uit die webservers en applicaties onbedoeld aan bezoekers tonen.
kind: procedure
platform: Windows en Linux
difficulty: beginner
tech: [Nginx, Apache, IIS, PHP]
tags: [information disclosure, stacktrace, directory listing, foutpagina, hardening]
wp: [B1-K1-W2, P2-K2-W1]
status: general
source: OWASP | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Stacktraces, versienummers en bestandslijsten vertellen een aanvaller welke software je gebruikt, hoe paden lopen en waar back-ups staan. Bezoekers hebben die informatie niet nodig.

## Nginx

```text
server_tokens off;
autoindex off;

location ~ /\.(?!well-known) {
    deny all;
}
```

Het laatste blok blokkeert onder meer `.git` en `.env`.

## Apache

```text
ServerTokens Prod
ServerSignature Off
TraceEnable Off

<Directory /var/www/html>
    Options -Indexes
</Directory>
```

## PHP en ASP.NET

```text
display_errors = Off
log_errors = On
expose_php = Off
```

In IIS zet je dit in `web.config`:

```xml
<system.webServer>
  <directoryBrowse enabled="false" />
  <httpErrors errorMode="DetailedLocalOnly" />
</system.webServer>
```

In ASP.NET Core gebruik je de developer exception page alleen in de omgeving Development en in productie `UseExceptionHandler`.

## Foutafhandeling in de applicatie

Geef de gebruiker een korte melding met een referentienummer en schrijf de details naar het log. Laat SQL-fouten, paden en frameworkversies nooit in een API-antwoord terechtkomen.

## Testen

```bash
curl -sI http://localhost/
curl -s -o /dev/null -w '%{http_code}\n' http://localhost/.git/config
curl -s http://localhost/bestaat-niet
curl -s http://localhost/uploads/
```

Kijk naar de headers `Server` en `X-Powered-By`, en of er een "Index of"-pagina verschijnt. Zoek ook in de webroot naar `.bak`, `.old` en `.zip` en verplaats die.

Versies verbergen vervangt geen patchen: het maakt verkennen alleen lastiger.

## Controle achteraf

- Controleer de configuratie met `nginx -t` of `apachectl configtest` en herlaad daarna.
- De testverzoeken tonen geen versies, paden of bestandslijsten.
- Een opzettelijke fout in de testomgeving geeft een neutrale pagina en een logregel.

---
id: securitylogging-applicaties-wat-loggen
title: Securitylogging in applicaties: welke gebeurtenissen je vastlegt en wat juist niet
category: security
subcategory: detectie en monitoring
description: Bepaal welke aanmeld-, autorisatie- en wijzigingsgebeurtenissen een applicatie logt zonder geheimen of onnodige persoonsgegevens te lekken.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Logging, SIEM, JSON]
tags: [securitylogging, audittrail, avg, detectie, log injection]
wp: [B1-K1-W2, P2-K2-W2]
status: general
source: OWASP | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een incident wil je kunnen zeggen wie wat deed, wanneer, vanaf waar en met welk resultaat. Tegelijk mag het logbestand zelf geen buit worden.

## Wel vastleggen

| Categorie | Voorbeelden |
| :--- | :--- |
| Aanmelden | Geslaagd, mislukt, uitloggen, blokkering, MFA gewijzigd |
| Autorisatie | Geweigerde toegang, rol toegekend of ingetrokken |
| Account | Aanmaken, verwijderen, e-mailadres of wachtwoord gewijzigd |
| Gegevens | Export, bulkverwijdering, inzage in gevoelige records |
| Beheer | Configuratiewijziging, API-sleutel aangemaakt, logging aangepast |

## Niet vastleggen

- Wachtwoorden, ook niet bij mislukte aanmeldingen.
- Sessie-ID's, tokens, resetlinks en API-sleutels.
- BSN, medische gegevens en volledige betaalkaartnummers.
- Complete request- of response-inhoud zonder filtering.
- Connectiestrings waarin een wachtwoord staat.

## Vaste velden

```json
{
  "tijd": "2026-12-10T09:14:22Z",
  "gebeurtenis": "autorisatie_geweigerd",
  "gebruiker_id": "u-1042",
  "bron_ip": "192.0.2.15",
  "object": "factuur/8812",
  "resultaat": "geweigerd",
  "request_id": "7f3a9c"
}
```

Gebruik UTC, een intern gebruikers-ID in plaats van een naam, en een request-ID om regels te koppelen.

## Technische eisen

- Schrijf gestructureerd en codeer invoer, zodat regeleinden geen nepregels maken (log injection).
- Stuur logs naar een centrale opslag waar de applicatie niet kan wissen.
- Stel bewaartermijn en leesrechten vast; IP-adressen en gebruikers-ID's zijn persoonsgegevens.
- Signaleer ook wanneer een bron stopt met loggen.

## Eerste alarmregels

- Veel mislukte aanmeldingen op één of juist veel accounts.
- Een nieuwe beheerrol buiten een bekende wijziging.
- Ongewoon grote export.

## Controle achteraf

- Voer in de testomgeving een mislukte aanmelding, geweigerde toegang en rolwijziging uit en zoek ze terug.
- Zoek in de logs naar het gebruikte testwachtwoord en token: geen treffers.
- Tijdstempels van applicatie en server komen overeen.
