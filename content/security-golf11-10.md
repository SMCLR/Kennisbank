---
id: command-injectie-shell-invoer-voorkomen
title: Command injection voorkomen: gebruikersinvoer nooit via de shell uitvoeren
category: security
subcategory: Applicatiebeveiliging
description: Hoe OS-command injection ontstaat en hoe je externe programma's veilig start zonder shell, met argumentlijsten en allowlists.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Python, Node.js, PowerShell]
tags: [command injection, os command injection, shell, subprocess, execfile, argumentinjectie, allowlist, invoervalidatie]
wp: [P2-K2-W1]
status: general
source: OWASP Cheat Sheet Series | https://cheatsheetseries.owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Command injection ontstaat als een applicatie invoer in een tekstregel plakt en die door een shell laat uitvoeren. De shell kent betekenis toe aan tekens als `;`, `|`, `&` en `$( )`. Wie als hostnaam `server01; id` invult, krijgt dan een tweede commando uitgevoerd met de rechten van de applicatie.

## Voorkeursvolgorde

1. Gebruik een ingebouwde bibliotheekfunctie in plaats van een extern programma (bestanden kopieren, DNS opvragen, archiveren).
2. Moet het toch, start het programma direct met een lijst losse argumenten, zonder shell.
3. Controleer elke waarde vooraf tegen een allowlist of een strikt type.
4. Draai de dienst met een account met minimale rechten.

## Veilig en onveilig

| Taal | Onveilig | Veilig |
| :--- | :--- | :--- |
| Python | `os.system`, `shell=True` | `subprocess.run` met een lijst |
| Node.js | `exec` met samengestelde tekst | `execFile` of `spawn` zonder `shell`-optie |
| PowerShell | `Invoke-Expression` | `& $programma $argument` |
| PHP | `shell_exec` met invoer | bibliotheekfunctie, of `proc_open` met een array |

```python
import ipaddress
import subprocess

def ping(invoer: str) -> str:
    adres = ipaddress.ip_address(invoer)  # ValueError bij iets anders dan een IP-adres
    resultaat = subprocess.run(
        ["ping", "-c", "1", str(adres)],
        capture_output=True, text=True, timeout=10,
    )
    return resultaat.stdout
```

De optie `-c` geldt voor ping op Linux; op Windows is het `-n`.

## Aandachtspunten

- **Argumentinjectie:** ook zonder shell kan een waarde die met `-` begint als optie worden gelezen. Weiger zulke waarden, of zet `--` ervoor als het programma dat ondersteunt.
- **Windows-batchbestanden:** `.bat` en `.cmd` worden door `cmd.exe` verwerkt, ook als je zelf geen shell vraagt. Geef daar geen onvertrouwde invoer aan door.
- **Filteren van tekens** (een blokkadelijst) is geen goede verdediging: er is bijna altijd een variant die je mist.

## Controle achteraf

1. Zoek in de broncode op `shell=True`, `os.system`, `exec(` en `Invoke-Expression` en beoordeel elke treffer.
2. Voer in een testomgeving waarden in als `127.0.0.1; id` en `-h`; beide moeten worden geweigerd.
3. Controleer onder welk account het proces draait en of dat geen beheerrechten heeft.

---
id: onveilige-deserialisatie-risico-verdediging
title: Onveilige deserialisatie: hoe het misgaat en hoe je het voorkomt
category: security
subcategory: Applicatiebeveiliging
description: Waarom het deserialiseren van onvertrouwde data tot code-uitvoering kan leiden en welke veilige alternatieven er zijn.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Python, Java, .NET, PHP]
tags: [deserialisatie, insecure deserialization, pickle, yaml safe_load, binaryformatter, objectinputfilter, unserialize, remote code execution]
wp: [P2-K2-W1]
status: general
source: OWASP Cheat Sheet Series | https://cheatsheetseries.owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Serialisatie zet een object om in bytes of tekst; deserialisatie bouwt het weer op. Bij formaten die zelf mogen bepalen welke klasse wordt aangemaakt, kan een aanvaller objecten laten bouwen die tijdens het inladen code uitvoeren. De controle achteraf komt dan te laat: het misbruik gebeurt al tijdens het inlezen.

## Waar zit de invoer?

Denk aan cookies, verborgen formuliervelden, berichten uit een wachtrij, cachewaarden, geuploade bestanden en API-body's. Alles wat een gebruiker of ander systeem kan aanpassen is onvertrouwd.

## Risicovol en veiliger

| Platform | Risicovol bij onvertrouwde data | Veiliger |
| :--- | :--- | :--- |
| Python | `pickle.loads`, `yaml.load` met een onveilige loader | `json.loads`, `yaml.safe_load` |
| Java | `ObjectInputStream.readObject` | JSON met vaste doelklasse; anders een `ObjectInputFilter` |
| .NET | `BinaryFormatter` (verwijderd in .NET 9) | `System.Text.Json` met een vast type |
| PHP | `unserialize` | `json_decode` |

## Verdediging in stappen

1. Vervang native serialisatie door een puur dataformaat zoals JSON.
2. Lees in naar een vast, bekend type en valideer daarna velden, lengtes en waardebereiken.
3. Laat het formaat nooit de klassenaam kiezen. Zet polymorfe typeherkenning in JSON-bibliotheken uit, of beperk die tot een allowlist.
4. Moet een client data terugsturen, onderteken die dan met een HMAC en controleer de handtekening voor het inlezen.
5. Houd bibliotheken actueel en draai de dienst met minimale rechten.

```python
import hashlib
import hmac
import json

def lees_token(data: bytes, handtekening: str, sleutel: bytes) -> dict:
    verwacht = hmac.new(sleutel, data, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(verwacht.encode(), handtekening.encode()):
        raise ValueError("ongeldige handtekening")
    return json.loads(data)
```

Een handtekening beschermt tegen aanpassen, niet tegen meelezen. Lekt de sleutel, dan vervalt de bescherming; bewaar die daarom in een secretbeheeroplossing.

## Controle achteraf

1. Zoek in de code op de functies uit de tabel en leg per treffer vast waar de data vandaan komt.
2. Stuur in een testomgeving een aangepaste waarde mee; de applicatie moet die weigeren en de poging loggen.
3. Controleer in de dependencyscan of serialisatiebibliotheken bekende kwetsbaarheden hebben.

---
id: mass-assignment-overposting-voorkomen
title: Mass assignment (overposting) voorkomen in formulieren en API's
category: security
subcategory: Applicatiebeveiliging
description: Hoe aanvallers extra velden zoals isAdmin meesturen en hoe je met expliciete allowlists en DTO's alleen toegestane velden accepteert.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [API, Python, ASP.NET Core, Laravel, Django]
tags: [mass assignment, overposting, dto, allowlist, api beveiliging, isadmin, autobinding, rechtenverhoging]
wp: [P2-K2-W1]
status: general
source: OWASP Cheat Sheet Series | https://cheatsheetseries.owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel frameworks koppelen de velden uit een verzoek automatisch aan een object of databaserecord. Dat is handig, maar een aanvaller kan velden meesturen die niet in het formulier staan. Een profielwijziging met `isAdmin: true` of een gewijzigd `saldo` wordt dan zonder foutmelding opgeslagen.

## Voorbeeld van het misbruik

```http
PATCH /api/profiel HTTP/1.1
Content-Type: application/json

{"weergavenaam": "Sam", "isAdmin": true, "emailBevestigd": true}
```

Veldnamen zijn vaak af te leiden uit API-antwoorden, documentatie of foutmeldingen. Verbergen is dus geen bescherming.

## Oplossing: expliciete allowlist

Maak per actie een apart invoermodel (DTO) met alleen de velden die deze gebruiker bij deze actie mag wijzigen. Neem velden als rol, eigenaar, prijs en status daar niet in op.

```python
from pydantic import BaseModel, ConfigDict, Field

class ProfielWijziging(BaseModel):
    model_config = ConfigDict(extra="forbid")  # onbekende velden geven een fout
    weergavenaam: str = Field(min_length=1, max_length=60)
    taal: str = Field(pattern="^(nl|en)$")
```

## Per framework

| Framework | Maatregel |
| :--- | :--- |
| ASP.NET Core | Apart invoermodel; niet rechtstreeks aan de entiteit binden |
| Laravel | `$fillable` met toegestane velden, alleen gevalideerde data doorgeven |
| Django | `fields` expliciet opsommen in `ModelForm`, niet `"__all__"` |
| Django REST framework | Velden opsommen en gevoelige velden in `read_only_fields` |
| Node.js | Velden een voor een overnemen, niet het hele `req.body` doorgeven |

Een blokkadelijst (alles behalve deze velden) is zwakker: een later toegevoegde databasekolom is dan automatisch schrijfbaar.

Rechten wijzigen hoort in een eigen endpoint met een autorisatiecontrole en logging.

## Controle achteraf

1. Stuur als gewone testgebruiker een verzoek met extra velden zoals `isAdmin` en `eigenaarId`.
2. Haal het record opnieuw op en controleer in de database dat alleen toegestane velden zijn veranderd.
3. Voeg dit als geautomatiseerde test toe, zodat een nieuw veld de beveiliging niet ongemerkt omzeilt.

---
id: race-conditions-toctou-beveiligingslek
title: Race conditions en TOCTOU als beveiligingslek in applicaties
category: security
subcategory: Applicatiebeveiliging
description: Hoe gelijktijdige verzoeken controles omzeilen en hoe atomaire operaties, locking en unieke beperkingen dat voorkomen.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [SQL, API, Python]
tags: [race condition, toctou, locking, select for update, atomaire update, idempotency key, dubbel uitbetalen, concurrency]
wp: [P2-K2-W1]
status: general
source: OWASP Foundation | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

TOCTOU betekent time of check to time of use: tussen het controleren en het gebruiken verandert de toestand. Een webshop leest het tegoed, ziet dat het genoeg is en schrijft daarna af. Komen er tien verzoeken tegelijk binnen, dan kunnen ze allemaal de oude waarde zien en wordt een tegoedbon meerdere keren verzilverd.

## Kwetsbare plekken

- Saldo, voorraad, tegoedbonnen en kortingscodes.
- Eenmalige tokens en uitnodigingen.
- Limieten per gebruiker, zoals een maximum aantal pogingen.
- Bestanden: eerst testen of iets bestaat en daarna pas aanmaken.

## Oplossingen

Maak controle en wijziging een ondeelbare handeling in de database:

```sql
UPDATE rekening
SET saldo = saldo - 50
WHERE id = 17 AND saldo >= 50;
```

Controleer daarna het aantal geraakte rijen. Bij nul was er onvoldoende saldo en voer je niets uit.

Zijn meerdere stappen nodig, vergrendel dan de rij binnen een transactie:

```sql
BEGIN;
SELECT saldo FROM rekening WHERE id = 17 FOR UPDATE;
-- controleer het saldo in de applicatie en werk daarna bij
UPDATE rekening SET saldo = saldo - 50 WHERE id = 17;
COMMIT;
```

| Probleem | Maatregel |
| :--- | :--- |
| Code twee keer verzilveren | Unieke beperking op code en gebruiker |
| Dubbel verzonden betaling | Idempotency key opslaan met unieke beperking |
| Bestand aanmaken | In een keer exclusief openen, in Python `open(pad, "x")` |
| Meerdere applicatieservers | Locking in de database, niet alleen in het geheugen van een proces |

Een uitgeschakelde knop in de browser voorkomt alleen per ongeluk dubbelklikken, geen misbruik.

## Testen

Stuur in een testomgeving veel gelijke verzoeken tegelijk:

```bash
seq 20 | xargs -P 20 -I{} curl -s -o /dev/null -w "%{http_code}\n" -X POST https://app.test/api/bon/verzilver -d "code=TEST10"
```

Voeg de sessiecookie van een testgebruiker toe als het endpoint inloggen vereist.

## Controle achteraf

1. Precies een verzoek slaagt; de rest krijgt een nette afwijzing.
2. Saldo en voorraad in de database kloppen en zijn niet negatief.
3. De unieke beperkingen bestaan echt in het schema, niet alleen in de applicatiecode.

---
id: ldap-injectie-zoekfilters-escapen
title: LDAP-injectie voorkomen bij zoekopdrachten tegen een directory
category: security
subcategory: Applicatiebeveiliging
description: Hoe ongefilterde invoer in LDAP-zoekfilters authenticatie kan omzeilen en hoe je speciale tekens correct escapet.
kind: reference
platform: Active Directory, OpenLDAP
difficulty: gemiddeld
tech: [LDAP, Python, Active Directory]
tags: [ldap injectie, ldap injection, zoekfilter, escaping, rfc 4515, escape_filter_chars, authenticatie, directory]
wp: [P2-K2-W1]
status: general
source: OWASP Cheat Sheet Series | https://cheatsheetseries.owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een applicatie die een filter samenstelt als `(&(uid=INVOER)(objectClass=person))` laat de gebruiker meeschrijven aan de zoekopdracht. Met `*` matcht het filter elk account, en met haakjes kan de structuur veranderen. Controleert de applicatie een wachtwoord via een filter als `(userPassword=INVOER)`, dan betekent `*` alleen "attribuut aanwezig".

## Tekens die je escapet in een filter

Volgens RFC 4515:

| Teken | Vervanging |
| :--- | :--- |
| `*` | `\2a` |
| `(` | `\28` |
| `)` | `\29` |
| `\` | `\5c` |
| NUL | `\00` |

Voor onderdelen van een DN (distinguished name) gelden andere regels (RFC 4514), onder meer voor `,` `+` `"` `<` `>` en `;`. Gebruik dus niet dezelfde functie voor beide.

## Gebruik de bibliotheekfunctie

Schrijf het escapen niet zelf. Voorbeeld met de Python-bibliotheek ldap3:

```python
from ldap3.utils.conv import escape_filter_chars

def zoek_gebruiker(conn, basis_dn: str, invoer: str):
    veilig = escape_filter_chars(invoer)
    conn.search(
        basis_dn,
        f"(&(objectClass=user)(sAMAccountName={veilig}))",
        attributes=["distinguishedName"],
    )
    return conn.entries
```

## Veilig authenticeren

1. Valideer de gebruikersnaam op toegestane tekens en lengte.
2. Zoek de DN op met een serviceaccount met alleen leesrechten, met een ge-escapete waarde.
3. Ga alleen verder bij precies een resultaat.
4. Controleer het wachtwoord door een bind met die DN uit te voeren, niet met een filter.
5. Weiger een leeg wachtwoord voor de bind: een bind met DN en leeg wachtwoord kan als niet-geauthenticeerde bind slagen.
6. Gebruik LDAPS of StartTLS en controleer het servercertificaat.

## Controle achteraf

1. Log in een testomgeving in met `*` als gebruikersnaam en met `admin)(` als variant; beide moeten worden geweigerd zonder serverfout.
2. Test een leeg wachtwoord bij een bestaand testaccount; dat moet mislukken.
3. Controleer dat het serviceaccount niets kan wijzigen en dat foutmeldingen geen filter of DN tonen.

---
id: subresource-integrity-webskimming-magecart
title: Externe scripts beveiligen met Subresource Integrity tegen webskimming
category: security
subcategory: Applicatiebeveiliging
description: Hoe gecompromitteerde scripts van derden betaalgegevens stelen en hoe SRI-hashes en een strak scriptbeleid dat beperken.
kind: procedure
platform: Web
difficulty: gemiddeld
tech: [HTML, CSP, OpenSSL]
tags: [subresource integrity, sri, webskimming, magecart, content security policy, third party scripts, supply chain, pci dss]
wp: [P2-K2-W1]
status: general
source: MDN Web Docs | https://developer.mozilla.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij webskimming (vaak Magecart genoemd) wordt een script op een betaalpagina aangepast, bijvoorbeeld bij een externe leverancier of CDN. Het kopieert ingevulde kaartgegevens naar een server van de aanvaller, terwijl de betaling gewoon werkt. Subresource Integrity (SRI) laat de browser een script alleen uitvoeren als de inhoud overeenkomt met een hash die jij hebt vastgelegd.

## Stappen

1. Inventariseer alle scripts op de betaal- en inlogpagina: herkomst, doel en eigenaar. Verwijder wat niet nodig is.
2. Gebruik een vaste versie van elke bibliotheek, geen `latest`-adres, of host het bestand zelf.
3. Bereken de hash van het beoordeelde bestand:

```bash
openssl dgst -sha384 -binary bibliotheek.min.js | openssl base64 -A
```

4. Zet de uitkomst in de scripttag:

```html
<script src="https://cdn.example.com/lib/1.4.2/bibliotheek.min.js"
        integrity="sha384-<berekende-hash>"
        crossorigin="anonymous"></script>
```

Voor een script van een andere origin moet de server CORS-headers sturen, anders blokkeert de browser het.

5. Beperk met Content Security Policy waar scripts vandaan mogen komen en waar data naartoe mag. Begin in meldmodus:

```text
Content-Security-Policy-Report-Only: script-src 'self' https://cdn.example.com; connect-src 'self'; form-action 'self'; object-src 'none'; base-uri 'none'
```

Voeg een rapportage-eindpunt toe om meldingen te verzamelen en schakel daarna over op `Content-Security-Policy`.

## Beperkingen

- Scripts die de leverancier doorlopend wijzigt, zoals sommige tagmanagers, passen niet bij een vaste hash.
- SRI controleert niet wat een toegestaan script later zelf inlaadt.
- Wie je eigen HTML kan aanpassen, kan ook de hash verwijderen. Bewaak daarom wijzigingen aan de pagina.
- Een iframe van de betaaldienst houdt kaartvelden buiten je pagina, maar de pagina eromheen blijft doelwit.

PCI DSS 4 stelt voor betaalpagina's eisen aan het beheer van scripts (6.4.3) en aan het signaleren van wijzigingen (11.6.1).

## Controle achteraf

1. Wijzig in een testomgeving een teken in het script; de browser moet het blokkeren en dit in de console melden.
2. Controleer in de ontwikkelaarstools dat er geen onbekende domeinen worden aangeroepen.
3. Controleer dat het betaalproces onder het nieuwe beleid nog volledig werkt.

---
id: fuzzing-basis-onverwachte-invoer-testen
title: Fuzzing: software testen met onverwachte en misvormde invoer
category: security
subcategory: Applicatiebeveiliging
description: Basisbegrippen van fuzzing, soorten fuzzers en hoe je crashes en bevindingen interpreteert.
kind: concept
platform: Linux, Windows, macOS
difficulty: gevorderd
tech: [Go, libFuzzer, AFL++]
tags: [fuzzing, fuzz testing, fuzzer, corpus, coverage guided, crash analyse, sanitizer, libfuzzer, afl]
wp: [P2-K2-W1]
status: general
source: Go-documentatie | https://go.dev/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een fuzzer voert automatisch grote aantallen vreemde invoer aan een programma en let op crashes, vastlopers en geheugenfouten. Het vindt vooral fouten in code die invoer ontleedt: bestandsformaten, protocollen en parsers.

## Soorten

| Soort | Werkwijze |
| :--- | :--- |
| Mutatiegebaseerd | Past bestaande voorbeeldbestanden willekeurig aan |
| Generatiegebaseerd | Bouwt invoer volgens een beschrijving van het formaat |
| Coverage-guided | Bewaart invoer die nieuwe codepaden raakt (libFuzzer, AFL++, Go) |
| Black-box netwerk of API | Stuurt afwijkende verzoeken zonder zicht op de code |

Begrippen: het **corpus** is de verzameling startvoorbeelden, de **harness** is de kleine functie die de invoer aan de te testen code geeft, en een **sanitizer** zoals AddressSanitizer maakt stille geheugenfouten zichtbaar.

## Voorbeeld in Go

Zet dit in een bestand dat eindigt op `_test.go`:

```go
package parser

import (
	"encoding/json"
	"testing"
)

func FuzzConfig(f *testing.F) {
	f.Add([]byte(`{"poort": 8080}`))
	f.Fuzz(func(t *testing.T, data []byte) {
		var cfg map[string]any
		if err := json.Unmarshal(data, &cfg); err != nil {
			return // ongeldige invoer netjes afwijzen is goed gedrag
		}
		if _, err := json.Marshal(cfg); err != nil {
			t.Fatalf("niet opnieuw te schrijven: %v", err)
		}
	})
}
```

Vervang de JSON-aanroepen door je eigen parser en start de test:

```bash
go test -fuzz=FuzzConfig -fuzztime=60s
```

## Bevindingen interpreteren

- Go bewaart falende invoer onder `testdata/fuzz/FuzzConfig/`; een gewone `go test` voert die daarna opnieuw uit.
- Groepeer crashes op oorzaak (stacktrace); honderd bestanden kunnen een fout zijn.
- Een crash of vastloper is minstens een risico op denial of service. Geheugencorruptie in C of C++ kan ernstiger zijn en verdient nader onderzoek.
- Geen crashes betekent niet veilig: bekijk of de fuzzer diep genoeg in de code komt.

Fuzz alleen eigen systemen of met schriftelijke toestemming, en nooit tegen productie.

## Controle achteraf

1. De falende invoer reproduceert de fout en zit na het herstel als test in de repository.
2. De test slaagt na de reparatie.
3. De bevinding staat met ernst en eigenaar in het ticketsysteem.

---
id: owasp-asvs-verificatieniveaus-webapplicatie
title: OWASP ASVS: webapplicaties toetsen aan verificatieniveaus
category: security
subcategory: Applicatiebeveiliging
description: Opbouw van de Application Security Verification Standard en hoe je de drie niveaus gebruikt als toetslijst bij ontwikkeling.
kind: reference
platform: Web
difficulty: gemiddeld
tech: [OWASP ASVS]
tags: [owasp, asvs, verificatieniveau, security requirements, toetslijst, webapplicatie, secure development, level 2]
wp: [P2-K2-W1]
status: general
source: OWASP Application Security Verification Standard | https://owasp.org/www-project-application-security-verification-standard/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De ASVS is een lijst met controleerbare beveiligingseisen voor webapplicaties en webservices. Waar de OWASP Top 10 vooral bewustzijn over risico's geeft, kun je met de ASVS per eis vaststellen of een applicatie eraan voldoet.

## Opbouw

Versie 5.0 (2025) is ingedeeld in 17 hoofdstukken, elk met secties en genummerde eisen. Voorbeelden van hoofdstukken:

| Hoofdstuk | Onderwerp |
| :--- | :--- |
| V1 | Encoding en sanitization |
| V2 | Validatie en bedrijfslogica |
| V6 | Authenticatie |
| V7 | Sessiebeheer |
| V8 | Autorisatie |
| V11 | Cryptografie |
| V16 | Beveiligingslogging en foutafhandeling |

Nummering verschilt tussen versies. Noteer daarom altijd de versie bij een eis, bijvoorbeeld `v5.0.0-6.2.1`.

## De drie niveaus

| Niveau | Bedoeling |
| :--- | :--- |
| L1 | Eerste laag: basiseisen tegen veelvoorkomende aanvallen |
| L2 | Geschikt als doel voor de meeste applicaties, zeker met gevoelige gegevens |
| L3 | Hoogste zekerheid voor kritieke systemen |

De niveaus stapelen: L2 omvat L1, L3 omvat alles daaronder.

## Gebruiken als toetslijst

1. Kies het doelniveau op basis van gegevens, gebruikers en gevolgen van misbruik, en laat dat vastleggen door de eigenaar.
2. Download de lijst van de projectpagina en streep niet-relevante hoofdstukken weg met een reden, bijvoorbeeld WebRTC.
3. Neem de eisen op als acceptatiecriteria bij user stories.
4. Leg per eis de status en het bewijs vast.

```text safe
Eis        : v5.0.0-<hoofdstuk.sectie.eis>
Niveau     : L2
Status     : voldoet / voldoet niet / niet van toepassing
Bewijs     : test, codeverwijzing of configuratie
Actie      : ticketnummer, eigenaar, datum
```

Een scanner dekt maar een deel van de eisen; veel punten vragen codereview, configuratiecontrole of handmatig testen. Een ingevulde lijst is geen officieel certificaat.

## Controle achteraf

1. Elke eis van het gekozen niveau heeft een status; niets staat leeg.
2. Bij "niet van toepassing" staat een reden.
3. Openstaande punten hebben een eigenaar en de toets wordt herhaald bij grote wijzigingen.

---
id: bedrijfslogica-kwetsbaarheden-misbruik
title: Kwetsbaarheden in bedrijfslogica: misbruik van legitieme functies
category: security
subcategory: Applicatiebeveiliging
description: Voorbeelden zoals negatieve aantallen en kortingsmisbruik en waarom scanners deze fouten meestal niet vinden.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Webapplicaties, API]
tags: [bedrijfslogica, business logic, negatieve aantallen, kortingsmisbruik, workflow omzeilen, abuse case, prijsmanipulatie, servervalidatie]
wp: [P2-K2-W1]
status: general
source: OWASP Web Security Testing Guide | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een logicafout is elk verzoek technisch geldig, maar het resultaat is iets wat de organisatie nooit bedoeld heeft. Er is geen vreemd teken of injectie nodig: de aanvaller gebruikt de functies in een andere volgorde, hoeveelheid of combinatie.

## Voorbeelden en maatregelen

| Misbruik | Maatregel op de server |
| :--- | :--- |
| Aantal -2 verlaagt het totaalbedrag | Alleen positieve gehele getallen met een maximum |
| Prijs aanpassen in het verzoek | Prijs altijd uit de eigen database halen |
| Betaalstap overslaan door direct de bevestiging aan te roepen | Orderstatus bijhouden en overgangen controleren |
| Korting behouden nadat artikelen uit de mand zijn gehaald | Korting opnieuw berekenen bij elke wijziging en bij afrekenen |
| Kortingscodes stapelen | Combinatieregels afdwingen en gebruik registreren |
| Retour met hoger bedrag dan betaald | Terugbetaling begrenzen op het werkelijk betaalde bedrag |

## Waarom scanners ze meestal niet vinden

Een scanner herkent patronen zoals foutmeldingen of teruggekaatste invoer. Hij weet niet dat een negatief totaal ongewenst is of dat levering pas na betaling mag. Een antwoord met status 200 ziet er voor hem goed uit. Daarvoor is kennis van de bedrijfsregels nodig.

## Zo spoor je ze op

1. Schrijf de bedrijfsregels uit als harde voorwaarden, bijvoorbeeld: totaal is nooit lager dan nul.
2. Maak bij elke user story een abuse case: wat als iemand dit tien keer doet, overslaat, omdraait of halverwege wijzigt?
3. Test grenswaarden: nul, negatief, zeer groot, decimalen en een andere valuta.
4. Roep stappen in de verkeerde volgorde en dubbel aan.
5. Dwing de regels server-side af, zo mogelijk ook met databasebeperkingen:

```sql
ALTER TABLE orderregel
ADD CONSTRAINT aantal_positief CHECK (aantal > 0);
```

6. Signaleer afwijkingen, zoals veel retouren of codes per account.

## Controle achteraf

1. Voor elke bedrijfsregel bestaat een geautomatiseerde test die ook de overtreding probeert.
2. Een handmatig aangepast verzoek in de testomgeving wordt geweigerd en gelogd.
3. De proceseigenaar heeft de regels en uitzonderingen bevestigd.

---
id: gebruikersnaam-enumeratie-voorkomen-login
title: Gebruikersnaam-enumeratie voorkomen bij inlog- en registratieformulieren
category: security
subcategory: Applicatiebeveiliging
description: Hoe verschillen in foutmeldingen en responstijd geldige accounts verraden en hoe je generieke antwoorden ontwerpt.
kind: concept
platform: Web
difficulty: gemiddeld
tech: [Authenticatie, Python]
tags: [gebruikersnaam enumeratie, user enumeration, account enumeratie, generieke foutmelding, timing, wachtwoord vergeten, registratie, login]
wp: [P2-K2-W1]
status: general
source: OWASP Cheat Sheet Series | https://cheatsheetseries.owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Als een aanvaller kan zien welke accounts bestaan, kan hij gericht wachtwoorden raden of phishing sturen. Het verschil zit in de tekst, de statuscode, de omvang van het antwoord, een doorverwijzing of de responstijd.

## Generieke antwoorden

| Formulier | Lekt informatie | Beter |
| :--- | :--- | :--- |
| Inloggen | "Onbekende gebruiker" of "Wachtwoord onjuist" | "De combinatie van gebruikersnaam en wachtwoord klopt niet" |
| Wachtwoord vergeten | "Dit adres kennen wij niet" | "Bestaat er een account, dan ontvang je een e-mail" |
| Registreren | "Dit e-mailadres is al in gebruik" | "Controleer je e-mail om verder te gaan" |
| Blokkering | Alleen bestaande accounts worden geblokkeerd | Zelfde gedrag voor bestaande en onbekende namen |

Bij registratie krijgt een bestaande gebruiker per mail het bericht dat er al een account is. Is de gebruikersnaam openbaar zichtbaar, dan is volledig verbergen niet mogelijk; beperk dan vooral het geautomatiseerd uitproberen.

## Responstijd gelijktrekken

Wachtwoordhashing is bewust traag. Sla je die over bij een onbekende gebruiker, dan antwoordt de server merkbaar sneller. Controleer daarom altijd een hash:

```python
import secrets
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

ph = PasswordHasher()
DUMMY_HASH = ph.hash(secrets.token_hex(16))

def login_ok(gebruiker, wachtwoord: str) -> bool:
    opgeslagen = gebruiker.hash if gebruiker else DUMMY_HASH
    try:
        ph.verify(opgeslagen, wachtwoord)
    except VerifyMismatchError:
        return False
    return gebruiker is not None
```

Verstuur e-mails asynchroon via een wachtrij, zodat ook herstel en registratie even snel reageren. Voeg rate limiting en MFA toe: generieke meldingen alleen stoppen raden niet.

## Controle achteraf

Vergelijk in een testomgeving een bestaand en een onbekend account, meerdere keren:

```bash
curl -s -o /dev/null -w "%{http_code} %{size_download} %{time_total}\n" https://app.test/login -d "user=test@app.test" -d "password=<wachtwoord>"
```

1. Statuscode, omvang en tekst zijn gelijk.
2. De tijden vertonen geen structureel verschil.
3. Ook registratie, herstel en API-endpoints zijn getest.
