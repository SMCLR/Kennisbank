---
id: secure-code-review-aandachtspunten
title: Code reviewen op beveiliging: waar je als reviewer op let
category: security
subcategory: applicatiebeveiliging
description: Praktische checklist om bij een code review gericht te zoeken naar fouten in invoer, authenticatie, autorisatie, geheimen en foutafhandeling.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Git, Python, SQL]
tags: [code review, secure coding, sql-injectie, autorisatie, owasp]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: OWASP Cheat Sheet Series | https://cheatsheetseries.owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een gewone review kijk je of de code doet wat gevraagd is. Bij een beveiligingsreview vraag je ook wat er gebeurt als iemand de code bewust verkeerd gebruikt.

## Wanneer gebruik je dit?

Bij elke wijziging die invoer verwerkt, rechten controleert, bestanden of databases benadert of met geheimen werkt.

## Eerst het overzicht

```bash safe
git diff main...HEAD --stat
git diff main...HEAD
```

Volg elke nieuwe invoer (formulier, URL, header, bestand, wachtrij) tot de plek waar die gebruikt wordt.

## Checklist

| Onderdeel | Vraag aan de code | Rood signaal |
| --- | --- | --- |
| Invoer | Wordt type, lengte en bereik op de server gecontroleerd? | Alleen controle in de browser |
| Injectie | Zijn query's geparametriseerd? | SQL of shellcommando met tekst aan elkaar geplakt |
| Uitvoer | Wordt uitvoer passend ge-escaped? | Ruwe invoer in HTML |
| Authenticatie | Gebruikt men een bestaande bibliotheek? | Eigen wachtwoordhashing of tokencontrole |
| Autorisatie | Mag deze gebruiker dit specifieke object zien? | Record ophalen op alleen een ID uit de URL |
| Geheimen | Komen sleutels uit een kluis of omgeving? | Token of wachtwoord in code of testbestand |
| Foutafhandeling | Blijft toegang dicht bij een fout? | Lege `except`, stacktrace naar de gebruiker |
| Logging | Staat er niets gevoeligs in de log? | Wachtwoord, sessietoken of volledige request gelogd |
| Afhankelijkheden | Is het nieuwe pakket nodig en onderhouden? | Onbekende naam die op een populair pakket lijkt |

## Voorbeeld

```python
# Fout: injectie, en iedereen kan elke factuur opvragen
cur.execute(f"SELECT * FROM factuur WHERE id = {factuur_id}")

# Beter: parameter en controle op eigenaar
cur.execute(
    "SELECT * FROM factuur WHERE id = %s AND klant_id = %s",
    (factuur_id, sessie.klant_id),
)
```

## Opmerkingen goed formuleren

1. Benoem het concrete misbruik: wie stuurt wat, en wat gebeurt er dan?
2. Geef aan of het punt de merge blokkeert.
3. Stel een oplossing voor.
4. Vraag om een test die het misbruik nabootst.

## Veelvoorkomende fouten

- Alleen de gewijzigde regels lezen en de aanroepende code overslaan.
- Vertrouwen op een groene scan. Een scanner begrijpt zelden of een gebruiker een object mag zien.
- Te grote wijzigingen accepteren; vraag om opsplitsen.

## Controle achteraf

- Alle blokkerende opmerkingen zijn opgelost en opnieuw bekeken.
- Er is een test die toegang met een verkeerd account weigert.
- Geheimen die in een commit stonden, zijn ingetrokken en niet alleen verwijderd.

---
id: ci-cd-pipeline-beveiligen-tokens-acties-derden
title: CI/CD-pipelines beveiligen: tokenrechten en acties van derden
category: security
subcategory: devsecops
description: Beperk de rechten van pipelinetokens, pin externe acties vast op een commit-hash en voorkom injectie via gebruikersinvoer.
kind: procedure
platform: GitHub Actions
difficulty: gevorderd
tech: [GitHub Actions, Git, OIDC]
tags: [ci/cd, github_token, supply chain, commit sha, pipeline-injectie]
wp: [B1-K1-W3, P2-K2-W1]
status: general
source: GitHub Docs | https://docs.github.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een pipeline heeft toegang tot je code, geheimen en vaak je productieomgeving. Je beperkt wat een gekaapte actie of kwaadaardige invoer daarmee kan doen.

## Wanneer gebruik je dit?

Bij elke nieuwe workflow, en bij controle van bestaande workflows die publiceren of uitrollen.

## Stap 1: minimale tokenrechten

Zet bovenaan de workflow de standaard laag en verhoog alleen per job.

```yaml
permissions:
  contents: read

jobs:
  release:
    runs-on: ubuntu-latest
    permissions:
      contents: write
    steps:
      - run: echo "alleen deze job mag schrijven"
```

Zodra je `permissions` opgeeft, krijgen niet-genoemde rechten geen toegang (op metadata lezen na). Gebruik voor cloudtoegang bij voorkeur OIDC (`id-token: write`) in plaats van een langlevende sleutel als secret.

## Stap 2: acties vastpinnen

Een tag zoals `v4` kan naar andere code verplaatst worden. Een volledige commit-hash niet. Zoek de hash op:

```bash safe
git ls-remote https://github.com/actions/checkout "refs/tags/v4*"
```

Staat er bij jouw tag ook een regel die eindigt op `^{}`, neem dan die hash. Gebruik hem zo:

```yaml
steps:
  - uses: actions/checkout@<commit-sha-van-40-tekens> # v4
    with:
      persist-credentials: false
```

Lees de code van een actie voordat je haar toevoegt en laat Dependabot de hashes bijwerken.

## Stap 3: injectie voorkomen

Een uitdrukking `${{ }}` wordt in het script geplakt voordat de shell start. Een titel van een pull request kan zo commando's uitvoeren.

```yaml
# Fout
- run: echo "${{ github.event.pull_request.title }}"

# Goed: via een omgevingsvariabele
- env:
    TITEL: ${{ github.event.pull_request.title }}
  run: echo "$TITEL"
```

> [!WAARSCHUWING] `pull_request_target` draait met rechten en secrets van de doelrepository. Haal daarin nooit code uit de pull request op om die te bouwen of uit te voeren.

## Overige maatregelen

| Risico | Maatregel |
| --- | --- |
| Directe uitrol naar productie | Environment met verplichte goedkeurder |
| Wijziging van workflows | CODEOWNERS op `.github/workflows/` plus verplichte review door code owners |
| Besmette eigen runner | Geen self-hosted runners voor publieke repositories |

## Veelvoorkomende fouten

- Een korte hash of branchnaam gebruiken bij `uses`.
- Denken dat maskering van secrets in logs uitlekken voorkomt.

## Controle achteraf

- Elke workflow heeft een `permissions`-blok.
- Elke externe `uses` verwijst naar 40 hexadecimale tekens.
- In `run`-blokken staat geen `${{ github.event... }}`.

---
id: git-geschiedenis-opschonen-gelekt-geheim
title: Een gelekt geheim uit de Git-geschiedenis verwijderen met git filter-repo
category: security
subcategory: devsecops
description: Verwijder een gelekte sleutel of wachtwoord met git filter-repo uit alle commits, nadat je het geheim eerst hebt geroteerd.
kind: procedure
platform: Windows, Linux, macOS
difficulty: gevorderd
tech: [Git, git-filter-repo, GitHub]
tags: [git filter-repo, replace-text, historie herschrijven, gelekt geheim, force push]
wp: [B1-K1-W3, B1-K2-W2]
status: general
source: GitHub Docs | https://docs.github.com/ | unverified | niet live gecontroleerd (2026-12)
source: git-filter-repo | https://github.com/newren/git-filter-repo | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je haalt een geheim uit alle commits, branches en tags. Dit artikel gaat vooral over de bediening van `git filter-repo`.

## Wanneer gebruik je dit?

Als een wachtwoord, token of privésleutel is gecommit.

> [!GEVAAR] Roteer eerst. Trek het geheim in bij de bron voordat je aan Git begint. Klonen, forks en caches kun je niet terughalen, dus opschonen maakt een gelekt geheim niet weer veilig.

## Stap 1: voorbereiden

`git filter-repo` is een aparte tool; installeer die via pip of je pakketbeheerder. Spreek een pushstop af, maak een verse kloon en bewaar apart een afgeschermde back-up.

```bash safe
git clone https://git.example.nl/team/app.git app-schoon
cd app-schoon
git log --all --oneline -- config/geheim.env
```

## Stap 2: herschrijven

> [!WAARSCHUWING] Deze commando's wissen gegevens uit de geschiedenis.

Een heel bestand verwijderen. Is het ooit hernoemd, geef dan ook de oude paden op.

```bash danger
git filter-repo --sensitive-data-removal --invert-paths --path config/geheim.env
```

Of alleen een waarde vervangen. Maak buiten de repository `vervang.txt`, met per regel een patroon:

```text
literal:<oud-wachtwoord>
regex:token=[A-Za-z0-9]{32}==>token=VERWIJDERD
```

```bash danger
git filter-repo --sensitive-data-removal --replace-text ../vervang.txt
```

Zonder `==>` wordt de vervanging `***REMOVED***`. Staat het geheim in een commitbericht, gebruik dan ook `--replace-message ../vervang.txt`. De optie `--sensitive-data-removal` vraagt een recente versie van de tool.

## Stap 3: publiceren

`filter-repo` kan de remote `origin` verwijderen. Controleer dat met `git remote -v` en voeg hem alleen dan weer toe.

```bash danger
git remote add origin https://git.example.nl/team/app.git
git push --force --mirror origin
```

> [!WAARSCHUWING] `--mirror` maakt de server gelijk aan jouw lokale refs. Branches die alleen op de server staan, verdwijnen. Werk daarom met een kloon waarin alle refs zijn opgehaald, wat `--sensitive-data-removal` doet.

Branchbescherming moet tijdelijk force-push toestaan; zet die daarna terug.

## Stap 4: opruimen bij anderen

- Laat iedereen opnieuw klonen. Mergen vanuit een oude kloon brengt het geheim terug.
- Bij GitHub kun je pull-request-refs niet zelf herschrijven; vraag GitHub Support om hulp.
- Verwijder `vervang.txt` en de back-up volgens afspraak.

## Veelvoorkomende fouten

- Alleen het bestand verwijderen in een nieuwe commit.
- Eén branch pushen en tags vergeten.

## Controle achteraf

- Maak een nieuwe kloon en zoek met `git log --all -p -S"<deel-van-geheim>"`; er hoort niets te verschijnen.
- Bevestig dat het oude geheim bij de dienst niet meer werkt.

---
id: diffie-hellman-forward-secrecy-uitleg
title: Diffie-Hellman en forward secrecy uitgelegd
category: security
subcategory: cryptografie
description: Hoe twee partijen over een onveilig kanaal een gedeelde sleutel afspreken en waarom tijdelijke sleutels oude sessies beschermen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [TLS, OpenSSL]
tags: [diffie-hellman, forward secrecy, ecdhe, x25519, sleuteluitwisseling]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: OpenSSL documentatie | https://docs.openssl.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je begrijpt hoe Diffie-Hellman een sleutel oplevert zonder die te versturen, en wat forward secrecy beschermt.

## Wanneer gebruik je dit?

Bij het beoordelen van TLS-, SSH- of VPN-instellingen.

## Het principe

Beide partijen kiezen een geheim getal, sturen elkaar een afgeleide publieke waarde en berekenen daarmee hetzelfde resultaat. Rekenvoorbeeld met veel te kleine getallen (p=23, g=5):

| Stap | Alice | Bob |
| --- | --- | --- |
| Geheim | a = 6 | b = 15 |
| Verstuurt | 5^6 mod 23 = 8 | 5^15 mod 23 = 19 |
| Berekent | 19^6 mod 23 = 2 | 8^15 mod 23 = 2 |

Een afluisteraar ziet 23, 5, 8 en 19. Bij echte groottes is het gedeelde geheim daaruit praktisch niet te berekenen. In de praktijk gebruik je vooral de variant op elliptische krommen (ECDH), zoals X25519.

## Voorbeeld met OpenSSL

```bash safe
openssl genpkey -algorithm X25519 -out alice.key
openssl genpkey -algorithm X25519 -out bob.key
openssl pkey -in alice.key -pubout -out alice.pub
openssl pkey -in bob.key -pubout -out bob.pub
openssl pkeyutl -derive -inkey alice.key -peerkey bob.pub -out s1.bin
openssl pkeyutl -derive -inkey bob.key -peerkey alice.pub -out s2.bin
cmp s1.bin s2.bin && echo gelijk
```

## Authenticatie hoort erbij

Kale Diffie-Hellman zegt niet met wie je praat. Een aanvaller in het midden kan twee aparte uitwisselingen opzetten. TLS lost dit op door de server de handshake te laten ondertekenen met de sleutel uit het certificaat.

## Forward secrecy

Bij ephemeral Diffie-Hellman (DHE, ECDHE) zijn de geheimen per sessie nieuw en worden ze daarna weggegooid. Lekt later de privésleutel van de server, dan zijn opgenomen oude sessies daarmee niet te ontsleutelen. Bij de oude RSA-sleuteluitwisseling kon dat wel.

TLS 1.3 gebruikt bij certificaathandshakes altijd (EC)DHE. Uitzonderingen zijn hervatting met alleen een vooraf gedeelde sleutel en 0-RTT-data.

## Controleren op een server

```bash safe
openssl s_client -connect example.org:443 -tls1_2 </dev/null
```

Een cipher die begint met `ECDHE` of `DHE` biedt forward secrecy. Dit toont alleen wat in deze ene verbinding is gekozen.

## Veelvoorkomende fouten

- Denken dat forward secrecy beschermt tegen een nu gehackte server.
- Zelf kleine of eigen DH-parameters maken.
- Sessieticketsleutels jarenlang niet vervangen.

## Controle achteraf

- `cmp` bevestigt dat beide geheimen gelijk zijn.
- De server biedt onder TLS 1.2 geen ciphers zonder (EC)DHE aan.
- Verwijder de oefensleutels na afloop.

---
id: digitale-handtekening-werking-ondertekenen-verifieren
title: Digitale handtekeningen: hoe ondertekenen en verifiëren werkt
category: security
subcategory: cryptografie
description: De rol van hash, privésleutel en publieke sleutel bij een digitale handtekening, en welke zekerheden die wel en niet geeft.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [OpenSSL, PowerShell]
tags: [digitale handtekening, hash, publieke sleutel, integriteit, verificatie]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: OpenSSL documentatie | https://docs.openssl.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je begrijpt hoe een ontvanger controleert dat gegevens niet gewijzigd zijn en van de houder van een bepaalde sleutel komen.

## Wanneer gebruik je dit?

Bij software-updates, scripts, certificaten, e-mail en documenten.

## De werking

1. De verzender berekent een hash van het bericht, bijvoorbeeld SHA-256.
2. Met de privésleutel maakt hij van die hash een handtekening.
3. De ontvanger berekent zelf de hash van het ontvangen bericht.
4. Met de publieke sleutel controleert hij of de handtekening bij die hash hoort.

Ondertekenen is niet hetzelfde als versleutelen: het bericht blijft gewoon leesbaar. Gangbare algoritmen zijn RSA-PSS, ECDSA en Ed25519.

## Wat je ermee weet

| Zekerheid | Wel of niet |
| --- | --- |
| Integriteit | Ja: elke wijziging laat de controle mislukken |
| Herkomst | Ja, als je zeker weet van wie de publieke sleutel is |
| Onweerlegbaarheid | Alleen als de privésleutel aantoonbaar onder één persoon viel |
| Vertrouwelijkheid | Nee |
| Tijdstip | Nee, daarvoor is een tijdstempeldienst nodig |

De koppeling tussen sleutel en eigenaar komt uit een certificaat van een vertrouwde CA, of uit een vingerafdruk die je via een ander kanaal vergelijkt.

## Voorbeeld

```bash safe
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -aes256 -out prive.pem
openssl pkey -in prive.pem -pubout -out publiek.pem
echo "versie 1.0" > release.txt
openssl dgst -sha256 -sign prive.pem -out release.sig release.txt
openssl dgst -sha256 -verify publiek.pem -signature release.sig release.txt
```

OpenSSL vraagt om een wachtzin voor de privésleutel. De laatste regel meldt `Verified OK`. Wijzig daarna het bestand en controleer opnieuw:

```bash safe
echo "extra regel" >> release.txt
openssl dgst -sha256 -verify publiek.pem -signature release.sig release.txt
```

Nu mislukt de verificatie.

Op Windows controleer je de handtekening van een programma met:

```powershell safe
Get-AuthenticodeSignature C:\Windows\System32\notepad.exe | Format-List Status, SignerCertificate
```

## Veelvoorkomende fouten

- De publieke sleutel van dezelfde onbetrouwbare downloadplek halen als het bestand.
- Een losse checksum als bewijs van herkomst zien.
- De privésleutel zonder wachtzin op een gedeelde server bewaren.

## Controle achteraf

- Het ongewijzigde bestand geeft `Verified OK` en het gewijzigde niet.
- De privésleutel is alleen leesbaar voor de eigenaar.
- Je kunt uitleggen waarom je de gebruikte publieke sleutel vertrouwt.

---
id: versleutelingsmodi-ecb-cbc-gcm-vergeleken
title: Versleutelingsmodi ECB, CBC en GCM vergeleken
category: security
subcategory: cryptografie
description: Waarom ECB patronen lekt, wat een IV of nonce doet en waarom authenticated encryption zoals GCM de voorkeur heeft.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [AES, OpenSSL, Python]
tags: [ecb, cbc, gcm, initialisatievector, authenticated encryption]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: NIST Computer Security Resource Center | https://csrc.nist.gov/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

AES versleutelt blokken van 16 bytes. De modus bepaalt hoe langere gegevens worden verwerkt, en dat maakt veel uit voor de veiligheid.

## Wanneer gebruik je dit?

Bij het kiezen of reviewen van versleuteling in applicaties, back-ups en protocollen.

## Vergelijking

| Eigenschap | ECB | CBC | GCM |
| --- | --- | --- | --- |
| Gelijke blokken zichtbaar | Ja | Nee, bij een goede IV | Nee, bij een unieke nonce |
| IV of nonce | Geen | Onvoorspelbaar per bericht | Uniek per sleutel, meestal 12 bytes |
| Wijziging wordt ontdekt | Nee | Nee | Ja, via de tag |
| Advies | Niet gebruiken | Alleen met aparte MAC | Voorkeur |

## ECB zichtbaar maken

Drie gelijke blokken met een oefensleutel:

```bash safe
printf 'AAAAAAAAAAAAAAAA%.0s' 1 2 3 |
  openssl enc -aes-128-ecb -K 000102030405060708090a0b0c0d0e0f -nopad | xxd
```

Je ziet drie identieke regels. Vervang `-aes-128-ecb` door `-aes-128-cbc` en voeg `-iv 0f0e0d0c0b0a09080706050403020100` toe: de regels verschillen nu.

## IV en nonce

De IV of nonce zorgt dat dezelfde tekst telkens andere cijfertekst geeft. Hij is niet geheim en gaat mee met het bericht. Bij GCM is hergebruik van een nonce met dezelfde sleutel zeer ernstig: inhoud lekt en vervalsen wordt mogelijk.

CBC zonder integriteitscontrole is kwetsbaar voor manipulatie en, als de applicatie opvulfouten verraadt, voor padding-oracle-aanvallen.

## GCM in Python

`openssl enc` ondersteunt geen GCM. Gebruik een bibliotheek, hier `cryptography`:

```python
import os
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

sleutel = AESGCM.generate_key(bit_length=256)
aes = AESGCM(sleutel)
nonce = os.urandom(12)
geheim = aes.encrypt(nonce, b"salarisgegevens", b"dossier-42")
print(aes.decrypt(nonce, geheim, b"dossier-42"))
```

Het derde argument wordt niet versleuteld, maar wel beschermd tegen wijziging. Past het niet, of is de cijfertekst aangepast, dan volgt `InvalidTag`.

## Veelvoorkomende fouten

- Een vaste IV in de code zetten.
- De standaardmodus van een bibliotheek niet controleren; soms is dat ECB.
- Ontsleutelde gegevens gebruiken voordat de controle geslaagd is.

## Controle achteraf

- Zoek in de code naar `ECB` en vaste IV-waarden.
- Wijzig één byte van de cijfertekst en controleer dat ontsleutelen met GCM mislukt.
- Twee keer dezelfde tekst versleutelen geeft verschillende uitvoer.

---
id: verouderde-cryptografie-md5-sha1-3des-uitfaseren
title: Verouderde cryptografie herkennen en uitfaseren: MD5, SHA-1, 3DES en RC4
category: security
subcategory: cryptografie
description: Waar zwakke algoritmen nog in systemen zitten, hoe je ze vindt en welke vervangers je kiest.
kind: procedure
platform: Windows, Linux
difficulty: gemiddeld
tech: [OpenSSL, OpenSSH, PowerShell, Nmap]
tags: [md5, sha-1, 3des, rc4, cipher-inventarisatie]
wp: [B1-K1-W3, B1-K3-W1]
status: general
source: NIST Computer Security Resource Center | https://csrc.nist.gov/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je maakt een overzicht van zwakke algoritmen en vervangt ze zonder diensten onverwacht te breken.

## Wanneer gebruik je dit?

Bij een hardeningronde, audit of migratie van oude systemen.

## Wat is het probleem?

| Algoritme | Probleem | Vervanger |
| --- | --- | --- |
| MD5 | Botsingen eenvoudig te maken | SHA-256 of SHA-3 |
| SHA-1 | Praktische botsingen aangetoond | SHA-256 of hoger |
| 3DES | Blok van 64 bits, afgeschreven door NIST | AES-GCM |
| RC4 | Statistische zwakheden, verboden in TLS | AES-GCM of ChaCha20-Poly1305 |

Voor wachtwoorden is ook kale SHA-256 ongeschikt; gebruik Argon2id, scrypt of bcrypt.

## Stap 1: vinden

TLS-diensten en certificaten, alleen op systemen waarvoor je toestemming hebt:

```bash safe
nmap --script ssl-enum-ciphers -p 443 server.example.nl
openssl x509 -in certificaat.pem -noout -text | grep "Signature Algorithm"
```

SSH-server:

```bash safe
sudo sshd -T | grep -Ei '^(ciphers|macs|kexalgorithms|hostkeyalgorithms)'
```

Windows-certificaatopslag:

```powershell safe
Get-ChildItem Cert:\LocalMachine\My |
    Where-Object { $_.SignatureAlgorithm.FriendlyName -match 'sha1|md5' } |
    Select-Object Subject, NotAfter, Thumbprint
```

Broncode en configuratie:

```bash safe
grep -rniE 'md5|sha-?1|3des|des-ede|rc4' --include='*.py' --include='*.conf' .
```

Kijk ook naar oude apparaten, VPN-profielen, SNMPv3-instellingen en Kerberos-accounts.

## Stap 2: beoordelen

Niet elke treffer is even erg. Een MD5-checksum om een kapotte download te herkennen is iets anders dan een MD5-handtekening. De SHA-1-handtekening van een vertrouwd rootcertificaat op zichzelf is ook geen probleem.

## Stap 3: vervangen

1. Noteer per vondst eigenaar, gebruikers en vervanger.
2. Log welke clients het oude algoritme nog gebruiken.
3. Schakel de nieuwe variant naast de oude in.
4. Zet de oude uit, eerst in test, met een terugvalplan.

## Veelvoorkomende fouten

- Alleen de voorkeursvolgorde aanpassen en het oude algoritme toegestaan laten.
- Interne systemen en back-upsoftware overslaan.
- Het algoritme uitzetten zonder gebruikers te inventariseren.

## Controle achteraf

- Een nieuwe scan toont geen 3DES of RC4 meer.
- Nieuwe certificaten zijn met SHA-256 of hoger ondertekend.
- Uitzonderingen hebben een eigenaar en einddatum.

---
id: side-channel-spectre-meltdown-beheer
title: Side-channel-aanvallen zoals Spectre en Meltdown: wat beheerders moeten doen
category: security
subcategory: systeembeveiliging
description: Uitleg van CPU-side-channelaanvallen en hoe microcode-, firmware-, OS- en hypervisorupdates samen de risico's beperken.
kind: procedure
platform: Windows, Linux, virtualisatie
difficulty: gevorderd
tech: [Linux, Windows, PowerShell, UEFI]
tags: [spectre, meltdown, side-channel, microcode, mitigatie]
wp: [B1-K3-W1, P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
source: The Linux Kernel documentation | https://docs.kernel.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je controleert of systemen beschermd zijn tegen bekende CPU-side-channels en houdt dat bij.

## Wanneer gebruik je dit?

Na een nieuwe CPU-kwetsbaarheid, bij nieuwe hardware en tijdens patchrondes.

## Wat gebeurt er?

Processors voeren instructies vooruit uit (speculatie). Het resultaat wordt teruggedraaid als de gok fout was, maar er blijven sporen achter, bijvoorbeeld in de cache. Door tijdverschillen te meten kan een aanvaller gegevens afleiden waar hij niet bij mag. Meltdown doorbrak de scheiding tussen programma en kernel; Spectre misleidt de sprongvoorspelling. Het risico is het grootst waar onbekende code naast gevoelige gegevens draait, zoals op virtualisatiehosts en terminalservers.

## Lagen die je bijwerkt

| Laag | Wat je doet |
| --- | --- |
| Firmware (BIOS/UEFI) | Update van de hardwareleverancier, bevat vaak microcode |
| Microcode | Ook via het besturingssysteem te laden |
| Besturingssysteem | Kernel- en beveiligingsupdates |
| Hypervisor | Host patchen; VM's daarna uit- en aanzetten voor nieuwe CPU-functies |
| Browser en applicaties | Actueel houden |

## Status op Linux

```bash safe
grep . /sys/devices/system/cpu/vulnerabilities/*
lscpu | grep -i 'model name'
sudo journalctl -k | grep -i microcode
```

Regels met `Mitigation` zijn afgedekt (lees ook eventuele toevoegingen over SMT), `Not affected` is niet gevoelig en `Vulnerable` vraagt actie. Microcode komt op Debian uit `intel-microcode` of `amd64-microcode`. Firmware-updates kun je op ondersteunde hardware bekijken met `fwupdmgr get-updates`.

## Status op Windows

Microsoft levert de module SpeculationControl. Voer dit uit in een beheerderssessie:

```powershell
Install-Module -Name SpeculationControl -Scope CurrentUser
Import-Module SpeculationControl
Get-SpeculationControlSettings
```

Sommige mitigaties op Windows Server moeten apart worden ingeschakeld; volg daarvoor het actuele advies van Microsoft.

## Werkwijze

1. Inventariseer CPU-typen en firmwareversies.
2. Test updates en meet de prestaties bij zware workloads.
3. Rol uit en herstart.
4. Controleer de status opnieuw.

## Veelvoorkomende fouten

- Alleen het OS patchen en firmware vergeten.
- `mitigations=off` als kernelparameter gebruiken voor extra snelheid.
- Denken dat een virusscanner dit oplost.

## Controle achteraf

- Geen onverklaarde `Vulnerable`-regels.
- Firmwareversie komt overeen met de uitgerolde versie.
- Resterende risico's zijn vastgelegd met eigenaar.

---
id: steganografie-verborgen-data-herkennen
title: Steganografie: verborgen gegevens in afbeeldingen en bestanden
category: security
subcategory: dreigingen
description: Hoe aanvallers data of code in onschuldig ogende bestanden verstoppen en welke signalen en tools helpen bij herkenning.
kind: concept
platform: Linux, Windows
difficulty: gemiddeld
tech: [ExifTool, binwalk, steghide]
tags: [steganografie, data-exfiltratie, metadata, forensisch onderzoek, malware]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: MITRE ATT&CK | https://attack.mitre.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Versleuteling verbergt de inhoud van een bericht, steganografie verbergt dat er een bericht is. Je leert de vormen en signalen herkennen.

## Wanneer gebruik je dit?

Bij onderzoek naar mogelijk datalekken of malware die ogenschijnlijk gewone afbeeldingen ophaalt.

## Veelgebruikte technieken

| Techniek | Werking | Signaal |
| --- | --- | --- |
| Minst significante bits | Data in de laatste bit van pixels | Statistische afwijkingen, niet met het oog zichtbaar |
| Achter het bestandseinde | Archief na de afbeelding geplakt | Bestand veel groter dan verwacht |
| Metadata | Tekst of code in EXIF-velden | Lange gecodeerde strings |
| Onzichtbare tekens | Zero-width tekens in tekst | Meer tekens dan je ziet |

Aanvallers gebruiken dit om configuratie of code binnen te halen, of om gegevens naar buiten te brengen.

## Onderzoeken

Werk op een kopie, in een afgeschermde analyseomgeving. Voer niets uit wat je vindt.

```bash safe
sha256sum verdacht.png
file verdacht.png
exiftool verdacht.png
binwalk verdacht.png
strings -n 12 verdacht.png | head -50
```

Voor specifieke formaten:

```bash safe
zsteg verdacht.png
steghide info verdacht.jpg
```

`zsteg` is bedoeld voor PNG en BMP. `steghide` werkt onder meer met JPEG, BMP en WAV, niet met PNG.

## Beoordelen

- Vergelijk hash en grootte met een betrouwbaar origineel.
- Kijk welk proces het bestand ophaalde en wat er daarna startte.
- Let op regelmatig verkeer naar afbeeldingen op onbekende domeinen.

Het gedrag eromheen is vaak sterker bewijs dan het bestand zelf: een script dat een plaatje downloadt en daarna PowerShell start, is verdacht.

## Beperken

- Uploads opnieuw coderen en metadata verwijderen.
- Uitgaand verkeer beperken en loggen.
- Scriptuitvoering beperken met applicatiebeheer.

## Veelvoorkomende fouten

- Concluderen dat een bestand schoon is omdat de tools niets vinden.
- Bewijsmateriaal uploaden naar een online dienst, waardoor gegevens uitlekken.
- Op het originele bestand werken.

## Controle achteraf

- De hash van het origineel is vastgelegd en ongewijzigd.
- Bevindingen, tools en versies staan in het incidentverslag.
- Betrokken domeinen en processen zijn doorgegeven voor monitoring.

---
id: data-at-rest-in-transit-in-use-versleuteling
title: Gegevens versleutelen at rest, in transit en in use
category: security
subcategory: cryptografie
description: Het verschil tussen de drie toestanden van data en welke maatregelen, zoals schijfversleuteling, TLS en confidential computing, daarbij horen.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [BitLocker, LUKS, TLS, Confidential Computing]
tags: [data at rest, data in transit, data in use, confidential computing, sleutelbeheer]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: NIST Computer Security Resource Center | https://csrc.nist.gov/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je kiest per toestand van gegevens een passende bescherming en weet welke dreiging die wel en niet afdekt.

## Wanneer gebruik je dit?

Bij het ontwerpen of controleren van een systeem met vertrouwelijke gegevens.

## De drie toestanden

| Toestand | Voorbeeld | Maatregel | Beschermt niet tegen |
| --- | --- | --- | --- |
| At rest | Schijf, database, back-up | BitLocker, LUKS, TDE, versleutelde back-up | Een aangemelde gebruiker of proces met toegang |
| In transit | Netwerkverkeer | TLS, SSH, IPsec, SMB-versleuteling | Misbruik op de eindpunten |
| In use | Werkgeheugen en CPU | Confidential computing | Fouten in de applicatie zelf |

## At rest controleren

```powershell safe admin
manage-bde -status C:
```

```bash safe
lsblk -f
```

Een LUKS-partitie heeft het type `crypto_LUKS`. Schijfversleuteling helpt vooral bij diefstal of een afgevoerde schijf. Op een draaiend, ontgrendeld systeem zijn de bestanden gewoon leesbaar.

## In transit controleren

```bash safe
openssl s_client -connect example.org:443 -brief </dev/null
```

```powershell safe admin
Get-SmbShare | Select-Object Name, EncryptData
```

`EncryptData` geldt per share; versleuteling kan ook voor de hele SMB-server aanstaan. Controleer bij TLS ook of de client het certificaat en de servernaam valideert. Versleuteling zonder die controle is te onderscheppen.

## In use

Confidential computing gebruikt hardware om geheugen af te schermen, ook voor de hypervisor of cloudbeheerder. Voorbeelden zijn AMD SEV-SNP en Intel TDX voor hele VM's en Intel SGX voor delen van een applicatie. Met attestatie controleer je op afstand of de omgeving echt en ongewijzigd is, voordat je sleutels vrijgeeft.

## Sleutelbeheer

Versleuteling is zo sterk als het beheer van de sleutels:

- Bewaar sleutels gescheiden van de gegevens, bijvoorbeeld in een KMS of HSM.
- Test het herstel met de herstelsleutel.
- Leg vast wie sleutels mag gebruiken en vervangen.

## Veelvoorkomende fouten

- Denken dat schijfversleuteling een gehackte server beschermt.
- Back-ups en exports onversleuteld laten.
- Intern netwerkverkeer als vanzelf veilig beschouwen.

## Controle achteraf

- Voor elke opslagplek en verbinding is de maatregel vastgelegd.
- Herstel met de herstelsleutel is getest.
- Verbindingen zonder versleuteling worden geweigerd, niet alleen ontraden.
