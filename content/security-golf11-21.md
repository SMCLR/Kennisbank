---
id: zakenreis-apparaten-risicolanden-grenscontrole
title: Zakenreizen naar risicolanden: leenlaptops, grenscontroles en terugkeerprocedure
category: security
subcategory: beleid en gedrag
description: Welke gegevens je meeneemt, hoe je apparaten en accounts beschermt en wat je na terugkomst controleert.
kind: procedure
platform: Windows, macOS, iOS, Android
difficulty: beginner
tech: [BitLocker, MFA, VPN]
tags: [zakenreis, leenlaptop, grenscontrole, reisbeveiliging, mfa]
wp: [B1-K1-W2]
status: general
source: Nationaal Cyber Security Centrum | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Medewerkers die naar een risicoland reizen nemen vaak gevoelige gegevens mee op laptop en telefoon. Dit artikel beschrijft welke apparaten je meeneemt, hoe je accounts beschermt en wat je na terugkomst doet. Het doel is dat verlies, diefstal of een controle onderweg zo weinig mogelijk gegevens blootgeeft.

## Voorafgaand aan de reis

1. Bepaal per reis welke gegevens echt nodig zijn. Veel werk kan via een webbrowser in de bedrijfscloud.
2. Gebruik een leenlaptop met een schone installatie en alleen de software die de reis nodig heeft.
3. Controleer of de schijf versleuteld is. Op een Mac gebruik je `fdesetup status`; stel op telefoons een sterke toegangscode in. Op Windows, in PowerShell als beheerder:

```powershell
Get-BitLockerVolume | Select-Object MountPoint, ProtectionStatus, VolumeStatus
```

4. Zet MFA aan voor alle accounts. Gebruik een beveiligingssleutel of een authenticator-app die ook zonder mobiel bereik werkt, en sla wachtwoorden niet op in de browser.
5. Maak een lijst van accounts en sessies die je meeneemt. Log uit bij alles wat je onderweg niet nodig hebt.

## Tijdens de reis

Neem geen gevoelige bestanden mee die je niet nodig hebt. Gebruik de VPN van de organisatie, maar controleer vooraf of VPN-gebruik in het land is toegestaan. Laat het apparaat niet onbeheerd achter en schakel de laptop vóór de grens helemaal uit, niet alleen in slaapstand. Sluit geen onbekende USB-sticks of laders aan die je krijgt aangeboden.

Wat je wettelijk moet doen bij een grenscontrole verschilt per land. Vraag dit vóór vertrek na bij je juridische afdeling en lees de reisadviezen van de overheid. Spreek vooraf af wat je doet als een ambtenaar om een wachtwoord of toegang tot een apparaat vraagt. Weigeren kan in sommige landen leiden tot vasthouding, inbeslagname of weigering van toegang; breng jezelf niet in gevaar. Meld het voorval zo snel mogelijk bij de securitycontactpersoon.

## Na terugkomst

Behandel het apparaat als mogelijk gecompromitteerd totdat de beheerder het heeft nagekeken. Wijzig vanaf een vertrouwd apparaat de wachtwoorden die je onderweg hebt gebruikt en trek actieve sessies in. Bij twijfel wordt het apparaat herinstalleerd.

| Moment | Actie |
|---|---|
| Voor vertrek | Schijfversleuteling controleren, MFA instellen, lijst van accounts |
| Tijdens de reis | Geen onbekende USB-apparaten of laders, VPN waar toegestaan |
| Na terugkomst | Controle door beheerder, wachtwoorden wijzigen, sessies intrekken |

## Controle achteraf

1. `Get-BitLockerVolume` toont voor de leenlaptop `ProtectionStatus` `On` en `VolumeStatus` `FullyEncrypted`.
2. Alle wachtwoorden die tijdens de reis zijn gebruikt, zijn gewijzigd.
3. Het apparaat is teruggegeven of herinstalleerd, en de beheerder heeft het verslag gezien.

---
id: google-workspace-beheer-beveiligen
title: Google Workspace-beheer beveiligen: tweestapsverificatie, beheerrollen en waarschuwingscentrum
category: security
subcategory: cloudbeveiliging
description: De belangrijkste beveiligingsinstellingen in de Google Admin-console voor een kleine organisatie.
kind: procedure
platform: Google Workspace
difficulty: gemiddeld
tech: [Google Workspace, Google Admin-console]
tags: [google-workspace, admin-console, tweestapsverificatie, beheerrollen, waarschuwingen]
wp: [B1-K2-W1]
status: general
source: Google Workspace | https://workspace.google.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Google Workspace-tenant bevat de e-mail, bestanden en agenda's van de hele organisatie. Met de Admin-console beheer je die omgeving. Open de console via admin.google.com met een beheerdersaccount. Menu's veranderen regelmatig, dus zoek op de naam van de instelling in plaats van op een vaste menulocatie.

## Beheerrollen

| Rol | Gebruik |
|---|---|
| Super-beheerder | Alleen voor beheer van de tenant, zo weinig mogelijk accounts |
| Helpdesk-beheerder | Wachtwoorden resetten en gebruikers ondersteunen |
| Gebruiker zonder beheerrol | Dagelijks werk |

- Houd minimaal twee super-beheerders aan, zodat herstel altijd mogelijk blijft.
- Gebruik voor dagelijks werk een gewoon account. Het beheeraccount gebruik je alleen voor beheertaken.
- Maak een noodaccount (een extra super-beheerder die je niet dagelijks gebruikt). Bewaar het wachtwoord en de beveiligingssleutel ervan in een kluis.

## Tweestapsverificatie

Zoek in de console naar tweestapsverificatie. Laat eerst alle beheerders een methode instellen, bij voorkeur een beveiligingssleutel, en verplicht daarna de verificatie. Geef de overige gebruikers een aanmeldperiode vóór je de verplichting voor hen aanzet; wie dan nog geen methode heeft, kan niet meer inloggen. Controleer ook of er nog oude app-wachtwoorden of onbekende apparaten toegang hebben.

## Waarschuwingscentrum

Het waarschuwingscentrum (Alert Center) toont onder meer meldingen over verdachte inlogpogingen, phishing en bepaalde beheerwijzigingen. Voor meldingen over extern gedeelde bestanden zijn regels nodig; wat mogelijk is, hangt af van je editie. Stel in wie die meldingen ontvangt en wie ze op werkdagen opvolgt. Een melding die niemand leest, helpt niet.

## Controle achteraf

1. Alle beheerders hebben tweestapsverificatie actief. Controleer dit per beheerrol.
2. Het aantal super-beheerders is gelijk aan het afgesproken aantal.
3. Een testmelding komt aan bij de juiste persoon.
4. Het noodaccount is één keer getest en het wachtwoord staat in de kluis.

---
id: server-side-template-injection-voorkomen
title: Server-side template injection (SSTI) herkennen en voorkomen
category: security
subcategory: webapplicatiebeveiliging
description: Hoe gebruikersinvoer in een template tot code-uitvoering op de server leidt en hoe je dat voorkomt.
kind: concept
platform: Linux, Windows
difficulty: gevorderd
tech: [Jinja2, Flask, OWASP]
tags: [ssti, template, webapplicatie, invoervalidatie, owasp]
wp: [P2-K1-W1]
status: general
source: OWASP | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij server-side template injection (SSTI) wordt gebruikersinvoer niet als gegeven verwerkt, maar als onderdeel van de template zelf. De template-engine voert die invoer dan uit. Het gevolg kan variëren van gegevens lekken tot volledige controle over de server. Dit artikel laat zien hoe het ontstaat en hoe je het voorkomt.

## Het patroon

Kwetsbare code in Python met Flask en Jinja2 bouwt de template samen uit tekst en invoer:

```python
from flask import Flask, request, render_template_string

app = Flask(__name__)

@app.route("/begroeting")
def begroeting_kwetsbaar():
    naam = request.args.get("naam", "")
    return render_template_string("<h1>Hallo " + naam + "</h1>")
```

Hier kan een invoer als `{{7*7}}` worden uitgerekend door de server. Dat is het signaal dat er SSTI is. Het veilige patroon geeft de invoer als variabele mee:

```python
@app.route("/begroeting")
def begroeting_veilig():
    naam = request.args.get("naam", "")
    return render_template_string("<h1>Hallo {{ naam }}</h1>", naam=naam)
```

Het verschil is dat de template vast staat en de invoer alleen als waarde wordt ingevuld en geëscaped.

## Herkennen in je code

Zoek in de broncode naar plaatsen waar templates uit tekst worden opgebouwd:

```bash
grep -rnE "render_template_string|from_string|Template\(" --include=*.py .
```

Niet elke treffer is een fout. Let op concatenatie, `format` of f-strings in de templatetekst. Dezelfde fout komt voor in andere engines, zoals Twig, FreeMarker en Velocity.

## Voorkomen

1. Gebruik vaste templatebestanden en geef invoer alleen als variabele mee.
2. Laat de escaping van de engine aan staan.
3. Valideer invoer waar mogelijk tegen een lijst met toegestane waarden. Moeten gebruikers zelf templates kunnen schrijven, gebruik dan de `SandboxedEnvironment` van Jinja2 en beschouw die als extra laag, niet als garantie.
4. Test alleen op je eigen applicatie en met onschuldige expressies zoals `{{7*7}}`.

## Controle achteraf

1. Elke treffer van de zoekopdracht is nagelopen; nergens wordt invoer in de templatetekst samengevoegd.
2. Een test met `{{7*7}}` in het invoerveld toont de tekst letterlijk en niet `49`.
3. De code-review of de scanner van de organisatie heeft de wijziging bekeken.

---
id: webformulieren-botmisbruik-tegengaan
title: Geautomatiseerd misbruik van webformulieren tegengaan: bots, honeypotvelden en CAPTCHA-alternatieven
category: security
subcategory: webapplicatiebeveiliging
description: Spam, nepregistraties en formuliermisbruik beperken zonder legitieme gebruikers te hinderen.
kind: procedure
platform: Linux, Windows
difficulty: gemiddeld
tech: [HTML, Python, nginx]
tags: [formulieren, bots, honeypot, rate-limiting, spam]
wp: [P2-K2-W1]
status: general
source: OWASP | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bots vullen formulieren in voor spam, nepregistraties en het testen van gestolen gegevens. Een CAPTCHA is één oplossing, maar die hindert gebruikers en is niet altijd toegankelijk. Dit artikel beschrijft drie lagen die elk een deel van het misbruik tegenhouden, zonder de gewone gebruiker te belasten.

## Laag 1: honeypotveld

Voeg een veld toe dat een mens nooit ziet of invult. Plaats het buiten beeld, niet met `display:none`, want sommige bots slaan verborgen velden over.

```html
<label class="buiten-beeld" aria-hidden="true">
  Laat dit veld leeg
  <input type="text" name="website" tabindex="-1" autocomplete="off">
</label>
```

Zonder bijbehorende CSS is het veld gewoon zichtbaar:

```css
.buiten-beeld {
  position: absolute;
  left: -10000px;
}
```

Controleer op de server of het veld leeg is. Een ingevuld veld wijst meestal op een bot, al kan automatisch invullen in de browser het soms ook vullen.

## Laag 2: tijdcontrole op de server

Een mens doet er minstens enkele seconden over om een formulier in te vullen. Sla bij het tonen van het formulier een tijdstempel op en controleer dat bij het versturen:

```python
def formulier_geldig(data, verstuurd_op, nu):
    if data.get("website"):
        return False
    if nu - verstuurd_op < 3:
        return False
    return True
```

Bewaar het tijdstempel in de sessie of onderteken het, anders kan een bot het zelf invullen. Geeft de functie `False` terug, antwoord dan met een foutstatus, zoals 400.

## Laag 3: snelheidslimiet

Beperk het aantal verzoeken per IP-adres. Bij nginx kan dat met de module `limit_req`. De regel `limit_req_zone` hoort in het `http`-blok, het `location`-blok in een `server`-blok:

```nginx
limit_req_zone $binary_remote_addr zone=formulier:10m rate=5r/m;

location /formulier {
    limit_req zone=formulier burst=10 nodelay;
    limit_req_status 429;
    proxy_pass http://127.0.0.1:8080;
}
```

Let op: gebruikers achter één NAT-adres delen die limiet. Stel de waarden daarom ruim in en controleer de logs.

## Controle achteraf

1. Een verzoek met het honeypotveld ingevuld wordt geweigerd. Test met:

```bash
curl -s -o /dev/null -w "%{http_code}\n" -X POST -d "naam=test&website=spam" https://testomgeving.example/formulier
```

2. Een normale inzending via de browser, na meer dan drie seconden, wordt geaccepteerd. Een weigering bij stap 1 bewijst op zichzelf weinig: curl heeft ook geen geldig tijdstempel.
3. Na ongeveer elf snelle verzoeken vanaf hetzelfde adres geeft nginx status 429 terug.

---
id: beheerinterfaces-afschermen-van-internet
title: Beheerinterfaces niet op internet: webbeheer afschermen met VPN, allowlist en extra authenticatie
category: security
subcategory: hardening
description: Waarom beheerpanelen van apparaten en applicaties niet publiek bereikbaar horen te zijn en hoe je dat controleert.
kind: procedure
platform: Linux, Windows
difficulty: gemiddeld
tech: [VPN, ufw, Test-NetConnection]
tags: [beheerinterface, vpn, allowlist, firewall, hardening]
wp: [B1-K2-W2]
status: general
source: Nationaal Cyber Security Centrum | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Webbeheerpanelen van routers, firewalls, NAS-apparaten en applicaties worden vaak door zoekmachines en scanners gevonden. Een paneel dat vanaf internet bereikbaar is, is een doelwit voor wachtwoordaanvallen en bekende kwetsbaarheden. Dit artikel beschrijft hoe je beheer achter een VPN of allowlist zet en hoe je controleert dat dat werkt.

## Inventariseren

1. Maak een lijst van alle beheerpoorten, zoals 443, 8443, 8080 en 22.
2. Controleer op het apparaat zelf welke poorten luisteren. Op Linux:

```bash
sudo ss -tlnp
```

3. Controleer in de router of firewall welke poorten naar binnen worden doorgestuurd (port forwarding). Een forward naar een beheerpaneel is de meest voorkomende oorzaak van een publieke blootstelling.

## Afschermen

Beheer hoort alleen bereikbaar te zijn vanaf het beheernetwerk of via de VPN. Een voorbeeld met ufw op Linux, waarbij 10.8.0.0/24 het VPN-adresbereik is.

Let op: na `enable` blokkeert ufw al het inkomende verkeer zonder allow-regel, ook andere diensten op de server. Sta die eerst toe, en controleer dat je SSH-sessie uit het genoemde bereik komt, anders sluit je jezelf buiten.

```bash
sudo ufw allow from 10.8.0.0/24 to any port 22 proto tcp
sudo ufw allow from 10.8.0.0/24 to any port 8443 proto tcp
sudo ufw default deny incoming
sudo ufw enable
sudo ufw status numbered
```

Verwijder bestaande bredere regels voor deze poorten, bijvoorbeeld `8443 ALLOW Anywhere`. Poorten die Docker publiceert, worden niet door deze regels tegengehouden.

Voeg daarnaast extra authenticatie toe waar het apparaat dat ondersteunt. Gebruik unieke beheerwachtwoorden en wijzig de standaardaccounts.

## Testen van buiten het netwerk

Test vanaf een verbinding buiten het kantoornetwerk, bijvoorbeeld een mobiele verbinding. Op Windows:

```powershell
Test-NetConnection -ComputerName <publiek-ip> -Port 8443
```

Voor een beheerpoort is `TcpTestSucceeded : False` het gewenste resultaat. Bij `True` is de poort van buiten bereikbaar; controleer dan de firewallregels en port forwarding.

## Controle achteraf

1. De test van buiten het netwerk geeft `TcpTestSucceeded : False` voor alle beheerpoorten.
2. Via de VPN is het beheerpaneel wel bereikbaar.
3. Het inventarisatieoverzicht en de regels in de firewall komen overeen.

---
id: kantoor-fysieke-beveiligingszones
title: Fysieke beveiligingszones in een kantoorgebouw: van openbaar gebied tot serverruimte
category: security
subcategory: fysieke beveiliging
description: Een kantoor indelen in zones met passende toegangsmaatregelen per zone.
kind: concept
platform: Kantoor, gebouw
difficulty: beginner
tech: [Toegangspas, Badgesysteem, ISO 27001]
tags: [fysieke-beveiliging, zones, toegangscontrole, serverruimte, kantoor]
wp: [B1-K1-W3]
status: general
source: ISO | https://www.iso.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Niet elke ruimte in een kantoor vraagt dezelfde bescherming. Een ontvangsthal moet bereikbaar blijven voor bezoekers, terwijl een serverruimte alleen voor een kleine groep toegankelijk hoort te zijn. Door het gebouw in zones in te delen, bepaal je per ruimte welke maatregelen passen. Dit sluit aan bij de fysieke beheersmaatregelen in hoofdstuk 7 van bijlage A van ISO/IEC 27001:2022.

## Zones

| Zone | Voorbeelden | Toegang | Maatregelen |
|---|---|---|---|
| Openbaar | Ontvangst, wachtruimte | Iedereen | Bezoekersregistratie, geen gevoelige documenten zichtbaar |
| Bedrijfszone | Kantoren, open werkplek | Medewerkers met pas | Badgelezer, clean desk-beleid |
| Beveiligde zone | Financiële administratie, HR-dossiers | Afgebakende groep | Pas met pincode, afsluitbare kasten |
| Technische zone | Serverruimte, netwerkkast | Beheerders | Toegangslog, camera, alarm bij open deur |

## Maatregelen per zone

- Bezoekers melden zich bij de ontvangst, krijgen een zichtbare pas en worden begeleid in de bedrijfszone.
- Badges geven alleen toegang tot de zones waarvoor ze nodig zijn. Verwijder toegang direct bij vertrek van een medewerker.
- Een serverruimte heeft een deur die altijd gesloten is, geen opslag van spullen en een register van wie er binnen is geweest.
- Camera's en toegangslogs bewaar je volgens de afspraken met de functionaris voor gegevensbescherming, omdat dit persoonsgegevens zijn.

## Controleren

Loop de zones eenmaal per jaar na met de vraag: waar kan iemand zonder pas komen, en wat zou hij daar kunnen zien of meenemen? Noteer de bevindingen en koppel ze aan een verantwoordelijke.

## Controle achteraf

1. Elke zone heeft een beschreven toegangsregel en een verantwoordelijke.
2. De lijst met badges is vergeleken met de actuele personeelslijst; vertrokken medewerkers hebben geen toegang meer.
3. De serverruimte is gesloten en de toegangslog is ingeschakeld.

---
id: laptop-evil-maid-dma-aanvallen
title: Laptops beschermen tegen fysieke aanvallen: evil maid en DMA via Thunderbolt
category: security
subcategory: endpointbeveiliging
description: Hoe aanvallers met korte fysieke toegang een laptop compromitteren en welke instellingen dat tegengaan.
kind: procedure
platform: Windows
difficulty: gevorderd
tech: [BitLocker, TPM, Secure Boot, Thunderbolt]
tags: [evil-maid, dma, thunderbolt, bitlocker, secure-boot]
wp: [B1-K3-W1]
status: general
source: Microsoft | https://www.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een evil maid-aanval krijgt iemand korte tijd fysiek toegang tot een laptop en installeert hij bijvoorbeeld een valse opstartlader. Bij een DMA-aanval (direct memory access) gebruikt een aanvaller een apparaat op een snelle poort, zoals Thunderbolt, om het geheugen van de laptop te lezen of te beschrijven. Beide aanvallen duren minuten. Dit artikel beschrijft de instellingen die dat voorkomen.

## Stap 1: schijfversleuteling met pincode

BitLocker moet aan staan. Gebruik daarbij een pincode bovenop de TPM, zodat de sleutel niet vrijkomt zonder dat de gebruiker iets invoert. Een pincode moet eerst via groepsbeleid zijn toegestaan ("Aanvullende verificatie bij opstarten vereisen"). Controleer in een opdrachtprompt als beheerder of er een herstelwachtwoord is en bewaar dat veilig buiten de laptop:

```powershell
manage-bde -protectors -get C:
```

Stel daarna de pincode in:

```powershell
manage-bde -protectors -add C: -TPMAndPIN
manage-bde -status C:
```

## Stap 2: Secure Boot controleren

Secure Boot zorgt dat alleen vertrouwde opstartcode draait. Controleer dit in PowerShell als beheerder:

```powershell
Confirm-SecureBootUEFI
```

Het resultaat moet `True` zijn. Bij `False` of een foutmelding moet je de UEFI-instellingen nakijken.

## Stap 3: DMA-bescherming en Thunderbolt

Open `msinfo32` en controleer de regel Kernel DMA Protection (kernel-DMA-beveiliging). Deze moet aan staan; daarvoor is ondersteuning in de firmware nodig. Zet in de UEFI-instellingen de Thunderbolt-beveiliging op de strengste stand die het apparaat ondersteunt. Schakel opstarten vanaf USB en netwerk uit als dat niet nodig is.

## Stap 4: UEFI-wachtwoord

Stel een UEFI-beheerwachtwoord in, zodat niemand de firmware-instellingen kan wijzigen. Noteer het wachtwoord in het beheersysteem van de organisatie, niet op de laptop zelf.

## Beperkingen

De pincode beschermt vooral een uitgeschakelde of in slaapstand (hibernate) gezette laptop. Laat gebruikers het apparaat daarom niet in de gewone slaapstand achterlaten. Vermoed je manipulatie, gebruik de laptop dan niet meer en laat hem door de beheerder of leverancier onderzoeken; een nieuwe Windows-installatie herstelt gemanipuleerde firmware niet.

## Controle achteraf

1. `manage-bde -status C:` toont dat de schijf is versleuteld en dat de beveiliging met TPM en pincode aanwezig is.
2. `Confirm-SecureBootUEFI` geeft `True`.
3. In `msinfo32` is Kernel DMA Protection zichtbaar en als ingeschakeld gemarkeerd.
4. Het UEFI-wachtwoord staat in het beheersysteem.

---
id: vergaderruimte-apparatuur-beveiligen
title: Vergaderruimte-apparatuur beveiligen: smart-tv's, draadloze presentatiesystemen en conferentiecamera's
category: security
subcategory: hardening
description: Risico's van AV-apparatuur in vergaderruimtes en basismaatregelen voor beheer en updates.
kind: procedure
platform: Netwerk, Windows, Linux
difficulty: gemiddeld
tech: [VLAN, ipconfig, Smart-TV, Conferentiecamera]
tags: [vergaderruimte, av-apparatuur, smart-tv, vlan, firmware]
wp: [B1-K3-W2]
status: general
source: Nationaal Cyber Security Centrum | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Smart-tv's, draadloze presentatiesystemen en conferentiecamera's zijn kleine computers met een netwerkaansluiting. Vaak heeft niemand ze in beheer, draaien ze oude firmware en hebben ze nog een standaardwachtwoord. Een aanvaller op hetzelfde netwerk kan zo'n apparaat overnemen en meeluisteren of meekijken. Dit artikel beschrijft de basismaatregelen.

## Risico's per apparaat

| Apparaat | Risico | Maatregel |
|---|---|---|
| Smart-tv | Casting staat open voor iedereen in het netwerk | Casting uitschakelen of met pincode |
| Draadloos presentatiesysteem | Verbinding zonder controle, schermdeling met onbekenden | Wachtwoord per vergadering, apart netwerk |
| Conferentiecamera | Remote-beheer met standaardaccount | Standaardwachtwoord wijzigen, remote-beheer uit |
| Alle apparaten | Verouderde firmware | Updateschema en einde-levensduur bijhouden |

## Netwerk

Plaats AV-apparatuur in een eigen VLAN, niet op het netwerk dat bezoekers gebruiken, en zonder toegang tot bestandsservers en beheersystemen. Zo is een gecompromitteerde tv geen toegangspunt naar het bedrijfsnetwerk.

Controleer op een laptop in het apparatennetwerk welk IP-adres en welke gateway je krijgt. Dit doe je met:

```powershell
ipconfig /all
Test-NetConnection -ComputerName <ip-bestandsserver> -Port 445
```

Het adres moet binnen het bereik van het apparatennetwerk liggen; anders zit de laptop niet in het juiste VLAN en zegt de test niets. De verbindingstest moet `TcpTestSucceeded : False` geven. `True` betekent dat de segmentatie niet werkt.

## Beheer

1. Wijzig alle standaardwachtwoorden en gebruik per apparaat een uniek wachtwoord.
2. Schakel niet-gebruikte diensten uit, zoals SSH en Telnet, en sta webbeheer alleen toe vanaf het beheernetwerk.
3. Zet beheerpagina's niet op internet. Zie het artikel over beheerinterfaces.
4. Neem apparaten op in het inventarisatieoverzicht met het model, de firmwareversie en de contactpersoon.

## Updates

Plan elk kwartaal een controle op firmware-updates. Vervang apparaten die de fabrikant niet meer ondersteunt. Meld persoonlijke accounts na gebruik af en wijzig wachtwoorden van gedeelde accounts periodiek.

## Controle achteraf

1. Alle standaardwachtwoorden zijn vervangen door een uniek wachtwoord per apparaat, opgeslagen in de wachtwoordkluis en niet in het inventarisatieoverzicht.
2. Vanuit het apparatennetwerk is er geen verbinding met bestandsservers of beheersystemen.
3. Elk apparaat staat in het inventarisatieoverzicht met een firmwareversie.

---
id: casus-solarwinds-supply-chain-aanval
title: Casus SolarWinds: een aanval via een vertrouwde software-update
category: security
subcategory: casussen
description: Hoe de Orion-update werd gemanipuleerd en welke lessen dit oplevert voor beheerders.
kind: reference
platform: Windows, Linux
difficulty: gevorderd
tech: [SolarWinds Orion, SBOM, Supply chain]
tags: [solarwinds, supply-chain, casus, software-update, orion]
wp: [P2-K2-W2]
status: general
source: CISA | https://www.cisa.gov/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De aanval op SolarWinds is een voorbeeld van een supply chain-aanval: de aanvaller bereikt zijn doel niet via de eigen software van het slachtoffer, maar via een vertrouwde leverancier. Dit artikel beschrijft het verloop op hoofdlijnen en de lessen voor beheerders. De details zijn gebaseerd op publieke rapporten van de Amerikaanse overheid en van de betrokken bedrijven.

## Verloop

1. In het voorjaar van 2020 kregen klanten van SolarWinds, een leverancier van netwerkbeheersoftware, een update voor het Orion-platform. Die update bevatte een kwaadaardige component, later SUNBURST genoemd.
2. De update was digitaal ondertekend, waardoor het er legitiem uitzag. Volgens SolarWinds hebben minder dan 18.000 klanten een gemanipuleerde versie geïnstalleerd; bij een veel kleinere groep volgde verdere inbraak.
3. De aanvallers waren al in 2019 de ontwikkelomgeving van SolarWinds binnengedrongen en voegden hun code tijdens het buildproces toe.
4. Na installatie wachtte de kwaadaardige code tot ongeveer twee weken voordat ze actief werd. In december 2020 maakte het beveiligingsbedrijf FireEye (later Mandiant) de aanval bekend.
5. De Amerikaanse overheid schreef de aanval toe aan de Russische buitenlandse inlichtingendienst SVR.

## Lessen voor beheerders

- Een geldige handtekening is geen garantie: hier was het pakket al vóór het ondertekenen besmet. Blijf herkomst en handtekening controleren en rol updates gefaseerd uit. Een test in een aparte omgeving vindt zulke verborgen code niet vanzelf.
- Monitor uitgaand verkeer van beheersoftware. Een server van een managementtool die plotseling verbindingen opzet met onbekende domeinen is een signaal.
- Beperk de rechten van beheersoftware. Een serviceaccount heeft alleen de rechten die het nodig heeft.
- Vraag leveranciers om een software bill of materials (SBOM) en om inzicht in hun build-omgeving.
- Houd een inventaris bij van welke versies van welke software draaien, zodat je snel weet waar je moet kijken.

## Praktische controle

Controleer of je beheersoftware uitgaande verbindingen maakt naar onbekende bestemmingen. Op Windows helpt een overzicht van verbindingen per proces:

```powershell
Get-NetTCPConnection -State Established |
  Select-Object RemoteAddress, RemotePort, OwningProcess,
    @{Name='Proces'; Expression={(Get-Process -Id $_.OwningProcess).ProcessName}}
```

Dit is een momentopname. Om afwijkingen structureel te zien is doorlopende monitoring nodig, ook van DNS-verzoeken: SUNBURST gebruikte DNS om contact te leggen.

## Controle achteraf

1. Alle beheersoftware staat in de inventaris met versie en leverancier.
2. Updates worden eerst in een testomgeving geïnstalleerd en pas daarna in productie.
3. Uitgaand verkeer van beheerservers wordt gelogd en periodiek beoordeeld.

---
id: casus-wannacry-ransomwareworm
title: Casus WannaCry: een ransomwareworm via ongepatcht SMBv1
category: security
subcategory: casussen
description: Verloop van de uitbraak in 2017 en de rol van patchen en uitschakelen van verouderde protocollen.
kind: reference
platform: Windows
difficulty: gemiddeld
tech: [SMBv1, MS17-010, PowerShell]
tags: [wannacry, ransomware, smbv1, patchen, casus]
wp: [P2-K2-W1]
status: general
source: Microsoft | https://www.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In mei 2017 verspreidde de ransomware WannaCry zich in enkele dagen over de hele wereld. De malware gebruikte een kwetsbaarheid in het SMBv1-protocol van Windows, waarvoor Microsoft in maart 2017 een patch had uitgebracht. Dit artikel beschrijft het verloop en de lessen die daaruit volgen voor het beheer van Windows-systemen.

## Verloop

1. De aanvallers gebruikten EternalBlue, een uitgelekte exploit van de Amerikaanse NSA, tegen SMBv1 op poort 445.
2. De malware verspreidde zichzelf als worm naar andere computers die dezelfde kwetsbaarheid hadden, zonder dat een gebruiker iets moest openen.
3. Op getroffen computers versleutelde WannaCry bestanden en eiste losgeld in bitcoin.
4. Een onderzoeker ontdekte dat de malware controleerde of een bepaalde domeinnaam bereikbaar was. Nadat hij die had geregistreerd, stopte de verspreiding grotendeels. Dat was een tijdelijke verlichting, geen oplossing.
5. Microsoft bracht na de uitbraak alsnog een patch uit voor niet meer ondersteunde versies, zoals Windows XP. Naar schatting waren meer dan 200.000 computers in ruim 150 landen getroffen.

## Lessen

- Patchen is de eerste verdediging. De patch was al twee maanden beschikbaar; installeer kritieke updates daarom snel.
- Schakel SMBv1 uit als het niet nodig is. Het protocol is verouderd en hoort niet meer op een netwerk.
- Blokkeer poort 445 aan de grens van het netwerk. Een SMB-poort hoort nooit vanaf internet bereikbaar te zijn.
- Maak back-ups die offline of onveranderbaar zijn, zodat ransomware ze niet kan versleutelen.

## SMBv1 uitschakelen

Controleer eerst, in PowerShell als beheerder, of de SMB-server SMBv1 nog accepteert:

```powershell
Get-SmbServerConfiguration | Select-Object EnableSMB1Protocol
```

Oude applicaties en apparaten kunnen dit protocol nog nodig hebben. Met `Set-SmbServerConfiguration -AuditSmb1Access $true` zie je in het logboek `Microsoft-Windows-SMBServer/Audit` welke clients het gebruiken. Schakel het daarna uit:

```powershell
Set-SmbServerConfiguration -EnableSMB1Protocol $false
```

Dit geldt alleen voor de serverkant. Verwijder het onderdeel volledig op Windows 10 en 11 met `Disable-WindowsOptionalFeature -Online -FeatureName SMB1Protocol`, of op Windows Server met `Uninstall-WindowsFeature FS-SMB1`, en herstart daarna. Uitschakelen vervangt de patch niet.

Controleer ook of poort 445 van buiten het netwerk niet bereikbaar is:

```powershell
Test-NetConnection -ComputerName <publiek-ip> -Port 445
```

## Controle achteraf

1. `EnableSMB1Protocol` staat op `False` op alle Windows-servers.
2. De test van buiten het netwerk geeft voor poort 445 geen verbinding. Sommige providers blokkeren die poort zelf, dus controleer ook de firewallregels.
3. De patchstatus van MS17-010 is gecontroleerd op alle systemen, inclusief verouderde apparaten.
4. Een herstel van een back-up is recent getest.
