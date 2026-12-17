---
id: eventlogs-snel-triageren-hayabusa-chainsaw
title: Windows-eventlogs snel doorzoeken met Hayabusa en Chainsaw
category: security
subcategory: forensisch onderzoek
description: Grote hoeveelheden evtx-bestanden met detectieregels terugbrengen tot een overzichtelijke tijdlijn.
kind: procedure
platform: Windows, Linux
difficulty: gemiddeld
tech: [Hayabusa, Chainsaw, Sigma]
tags: [evtx, hayabusa, chainsaw, sigma, tijdlijn]
wp: [P2-K2-W2]
status: general
source: Yamato Security Hayabusa | https://github.com/Yamato-Security/hayabusa | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een incident heb je vaak honderden evtx-bestanden. Hayabusa en Chainsaw passen detectieregels (onder andere Sigma) op die bestanden toe, zodat je eerst naar de verdachte gebeurtenissen kijkt.

## Voorbereiding

1. Kopieer de logs uit `C:\Windows\System32\winevt\Logs` naar een onderzoeksmap en werk alleen op de kopie.
2. Download de tools van de officiële GitHub-releases en controleer de herkomst.
3. De bestandsnaam van Hayabusa bevat het versienummer; hieronder heet het `hayabusa.exe`.

## Hayabusa: tijdlijn maken

```powershell
.\hayabusa.exe update-rules
.\hayabusa.exe eid-metrics -d D:\case\evtx
.\hayabusa.exe logon-summary -d D:\case\evtx
.\hayabusa.exe csv-timeline -d D:\case\evtx -m medium -U -o D:\case\timeline.csv
```

`-m medium` toont meldingen vanaf niveau medium en `-U` zet tijden in UTC. Subcommando's veranderen soms tussen hoofdversies; controleer met `.\hayabusa.exe help`.

## Chainsaw: jagen en zoeken

Chainsaw (van WithSecure Labs) gebruikt Sigma-regels met een mappingbestand, plus eigen regels.

```powershell
.\chainsaw.exe hunt D:\case\evtx -s sigma\ --mapping mappings\sigma-event-logs-all.yml -r rules\ --csv --output D:\case\chainsaw
.\chainsaw.exe search mimikatz -i D:\case\evtx
.\chainsaw.exe search -t "Event.System.EventID: =4104" D:\case\evtx
```

## Resultaten beoordelen

| Gebeurtenis | Betekenis |
|---|---|
| 4624 / 4625 | Geslaagde / mislukte aanmelding |
| 4688 | Nieuw proces (alleen met procescontrole aan) |
| 4104 | PowerShell script block logging |
| 7045 | Nieuwe service geïnstalleerd |
| 1102 | Security-log gewist |

Begin bij critical en high, zoek daarna rond dat tijdstip op dezelfde computer en hetzelfde account. Een treffer is een aanwijzing: beheertools geven vaak vals-positieven.

## Controle achteraf

1. De tijdlijn bevat de verwachte computers en periode; ontbrekende logs zijn genoteerd.
2. Belangrijke treffers zijn teruggezocht in het oorspronkelijke evtx-bestand.
3. Toolversie, regelversie, commando's en hashes staan in je onderzoeksnotities.

---
id: triagegegevens-verzamelen-kape
title: Triagegegevens van een Windows-systeem verzamelen met KAPE
category: security
subcategory: forensisch onderzoek
description: Met targets en modules snel de belangrijkste artefacten veiligstellen in plaats van een volledige schijfkopie.
kind: procedure
platform: Windows
difficulty: gemiddeld
tech: [KAPE, PowerShell]
tags: [kape, triage, artefacten, forensics, verzamelen]
wp: [P2-K2-W2]
status: general
source: Kroll KAPE | https://www.kroll.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

KAPE (Kroll Artifact Parser and Extractor) kopieert gericht bestanden zoals registerhives, eventlogs, prefetch en de MFT. Dat duurt veel korter dan een volledige schijfkopie, maar vervangt die niet als je ook verwijderde data moet kunnen onderzoeken.

## Begrippen

| Onderdeel | Functie |
|---|---|
| Target (`.tkape`) | Beschrijft welke bestanden worden gekopieerd |
| Module (`.mkape`) | Voert een programma uit dat de gegevens verwerkt |
| `KapeTriage` | Samengesteld target voor een brede eerste verzameling |
| `!EZParser` | Samengestelde module met de parsers van Eric Zimmerman |

## Stappen

1. Controleer of de licentie jouw gebruik toestaat en zorg voor toestemming voor het onderzoek.
2. Zet KAPE op een externe schijf. Installeer niets op het verdachte systeem.
3. Werk geheugen eerst veilig als je dat nodig hebt.
4. Start PowerShell als administrator en bekijk de beschikbare targets.

```powershell
.\kape.exe --tlist .
```

5. Verzamel naar de externe schijf en verpak het resultaat in een VHDX.

```powershell
.\kape.exe --tsource C: --tdest E:\case\targets --target KapeTriage --vhdx PC01
```

Voeg `--vss` toe om ook Volume Shadow Copies mee te nemen.

6. Verwerk de gegevens op je onderzoekswerkstation. Pak of koppel eerst de VHDX.

```powershell
.\kape.exe --msource F:\ --mdest D:\case\parsed --module !EZParser
```

`F:\` is hier de gekoppelde VHDX. De programma's die modules aanroepen moeten in `Modules\bin` staan.

Waarschuwing: de opties `--tflush` en `--mflush` wissen de inhoud van de doelmap. Gebruik ze nooit op een map met eerder verzameld bewijs.

## Controle achteraf

1. Het consolelog en de kopieerlog zijn bewaard en bevatten geen onverwachte fouten.
2. Belangrijke artefacten (hives, evtx, MFT) zijn werkelijk aanwezig.
3. De SHA-256 van de container is vastgelegd:

```powershell
Get-ChildItem E:\case\targets -File | Get-FileHash -Algorithm SHA256
```

4. Tijdstip, uitvoerder en overdracht staan in het bewijsformulier.

---
id: werkgeheugen-veiligstellen-winpmem-avml
title: Werkgeheugen veiligstellen op Windows en Linux met WinPmem en AVML
category: security
subcategory: forensisch onderzoek
description: Hoe je een geheugendump maakt van een draaiend systeem en wat je daarbij niet moet doen.
kind: procedure
platform: Windows, Linux
difficulty: gevorderd
tech: [WinPmem, AVML, Volatility 3]
tags: [geheugendump, winpmem, avml, ram, bewijs]
wp: [P2-K2-W2]
status: general
source: Microsoft AVML | https://github.com/microsoft/avml | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het werkgeheugen bevat processen, netwerkverbindingen, sleutels en code die niet op schijf staat. Bij uitschakelen is dat weg. Leg het daarom vast voordat je andere acties uitvoert.

## Niet doen

- Niet herstarten, uitschakelen of afmelden.
- De dump niet op de systeemschijf van het onderzochte apparaat opslaan.
- Geen virusscan, opschoonactie of onnodige programma's starten voor de dump.
- Niet eerst op een productiesysteem uitproberen: een driver kan een crash veroorzaken.

## Windows met WinPmem

Start een opdrachtprompt als administrator vanaf een externe schijf met voldoende ruimte (meer dan de hoeveelheid RAM). De bestandsnaam van de tool hangt af van de release.

```powershell
E:\tools\winpmem_mini_x64_rc2.exe E:\case\PC01-mem.raw
Get-FileHash E:\case\PC01-mem.raw -Algorithm SHA256
```

Beveiligingssoftware of geheugenintegriteit kan de driver blokkeren. Noteer dat en schakel niet zomaar beveiliging uit.

## Linux met AVML

AVML is een los uitvoerbaar bestand en vraagt geen eigen kernelmodule. Rootrechten zijn nodig.

```bash
cat /sys/kernel/security/lockdown
sudo /mnt/usb/avml /mnt/usb/case/server01.lime
sha256sum /mnt/usb/case/server01.lime
```

Staat kernel lockdown op `[confidentiality]`, dan kan AVML het geheugen niet lezen. In de modus `[integrity]` is `/dev/mem` geblokkeerd, maar kan AVML meestal nog via `/proc/kcore` lezen. Controleer in de uitvoer welke bron is gebruikt.

## Virtuele machines

Bij een VM is een snapshot met geheugen via de hypervisor vaak minder ingrijpend, omdat je in het gastsysteem niets hoeft te starten.

## Dump controleren

Op je onderzoekswerkstation met Volatility 3:

```bash
vol -f PC01-mem.raw windows.info
vol -f server01.lime banners.Banners
```

Voor verdere analyse van Linux-dumps heb je een symbooltabel nodig die precies bij de kernel past.

## Controle achteraf

1. Volatility herkent het besturingssysteem of de kernelbanner.
2. De hash van de werkkopie komt overeen met die van het origineel.
3. Tool, versie, begin- en eindtijd, gebruiker en eventuele foutmeldingen zijn genoteerd.
4. De dump is versleuteld opgeslagen: hij kan wachtwoorden en persoonsgegevens bevatten.

---
id: replay-downgrade-aanvallen-uitgelegd
title: Replay- en downgradeaanvallen: hoe nonces, tijdstempels en versieafspraken beschermen
category: security
subcategory: cryptografie
description: Waarom het opnieuw afspelen van berichten of terugvallen op oude protocolversies gevaarlijk is.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [TLS, OpenSSL, Kerberos]
tags: [replay, downgrade, nonce, tijdstempel, tls]
wp: [P2-K2-W2]
status: general
source: IETF RFC Editor | https://www.rfc-editor.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Versleuteling en handtekeningen alleen zijn niet genoeg. Bij een replay stuurt een aanvaller een geldig, onderschept bericht opnieuw. Bij een downgrade dwingt hij beide partijen naar een zwakkere versie of methode.

## Bescherming tegen replay

| Middel | Werking | Zwak punt |
|---|---|---|
| Nonce | Eenmalige waarde die de ontvanger maar een keer accepteert | Ontvanger moet gebruikte waarden bijhouden |
| Tijdstempel | Bericht verloopt na een kort venster | Klokken moeten gelijk lopen |
| Volgnummer | Oude of dubbele nummers worden geweigerd | Vraagt toestand per verbinding |
| Challenge-response | Antwoord is gebonden aan een verse uitdaging | Extra berichtuitwisseling |

Combineer tijdstempel en nonce: dan hoef je nonces alleen binnen het tijdvenster te onthouden. Beide moeten onder de handtekening vallen. Kerberos staat standaard maximaal 5 minuten klokverschil toe. In TLS 1.3 is 0-RTT-data wel gevoelig voor replay; gebruik het niet voor acties die iets wijzigen.

## Bescherming tegen downgrade

- Schakel oude versies op de server uit, dan valt er niets terug te vallen.
- TLS 1.3 bevat een markering in het serverantwoord waarmee een client een gedwongen terugval herkent.
- `TLS_FALLBACK_SCSV` beschermt clients die na een fout opnieuw proberen met een lagere versie.
- HSTS voorkomt dat een browser terugvalt op HTTP.
- MTA-STS of DANE voorkomt dat STARTTLS bij mailverkeer wordt weggehaald.

## Zelf testen

Test alleen eigen systemen.

```bash
openssl s_client -connect www.example.com:443 -tls1_1 -cipher 'DEFAULT@SECLEVEL=0' </dev/null
openssl s_client -connect www.example.com:443 -tls1_2 </dev/null
```

De eerste verbinding hoort te mislukken, de tweede te slagen. Zonder `SECLEVEL=0` kan je eigen OpenSSL TLS 1.1 al weigeren, en dan zegt de test niets over de server.

Voorbeeld voor nginx:

```text
ssl_protocols TLSv1.2 TLSv1.3;
```

## Controle achteraf

1. Een herhaald API-verzoek met dezelfde nonce wordt geweigerd.
2. Een verzoek met een verlopen tijdstempel wordt geweigerd.
3. De server accepteert alleen de bedoelde TLS-versies.
4. Servers synchroniseren hun tijd en afwijkingen worden bewaakt.

---
id: buffer-overflow-aslr-dep-stack-canaries
title: Buffer overflows en geheugenbescherming: ASLR, DEP en stack canaries uitgelegd
category: security
subcategory: kwetsbaarheden
description: Hoe geheugenfouten tot code-uitvoering leiden en welke maatregelen van compiler en besturingssysteem dat bemoeilijken.
kind: concept
platform: Windows, Linux
difficulty: gevorderd
tech: [GCC, MSVC, PowerShell]
tags: [buffer overflow, aslr, dep, stack canary, hardening]
wp: [P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een buffer overflow ontstaat als een programma meer gegevens schrijft dan in een buffer past. Daardoor worden aangrenzende gegevens overschreven, op de stack bijvoorbeeld het terugkeeradres. Een aanvaller kan zo de uitvoering omleiden.

```text
char naam[16];
strcpy(naam, invoer);   /* geen lengtecontrole */
```

## Beschermingen

| Maatregel | Wat het doet | Beperking |
|---|---|---|
| Stack canary | Controlewaarde voor het terugkeeradres; wijziging stopt het programma | Beschermt niet tegen heapfouten |
| DEP / NX | Gegevensgeheugen is niet uitvoerbaar | Te omzeilen door bestaande code te hergebruiken (ROP) |
| ASLR | Willekeurige geheugenadressen | Een adreslek kan het effect wegnemen |
| CFG / CET | Beperkt ongeldige sprongen en terugkeeradressen | Vereist ondersteuning in software en soms hardware |

De maatregelen versterken elkaar, maar lossen de fout niet op. Patchen en veilig programmeren blijven nodig.

## Controleren op Linux

```bash
cat /proc/sys/kernel/randomize_va_space
readelf -h ./app | grep Type
readelf -lW ./app | grep GNU_STACK
readelf -sW ./app | grep __stack_chk_fail
```

Waarde `2` betekent volledige ASLR. Type `DYN` past bij een positie-onafhankelijk programma. Bij `GNU_STACK` hoort `RW`, niet `RWE`. De laatste regel wijst op gebruik van stack canaries.

## Veilig bouwen

```bash
gcc -O2 -D_FORTIFY_SOURCE=2 -fstack-protector-strong -fPIE -pie -Wl,-z,relro,-z,now app.c -o app
gcc -g -fsanitize=address app.c -o app-test
```

De tweede opdracht maakt een testversie die geheugenfouten tijdens het testen meldt. Gebruik die niet in productie. In Visual C++ gaat het om `/GS`, `/DYNAMICBASE`, `/NXCOMPAT` en `/guard:cf`.

## Controleren op Windows

```powershell
Get-ProcessMitigation -System
Get-CimInstance Win32_OperatingSystem | Select-Object DataExecutionPrevention_SupportPolicy
```

## Controle achteraf

1. Compilerwaarschuwingen en testmeldingen zijn opgelost.
2. De productiebinary heeft de verwachte beschermingen.
3. Systeembrede mitigaties zijn niet uitgeschakeld voor een oude applicatie zonder vastgelegde uitzondering.

---
id: loopbaan-cybersecurity-rollen-certificeringen
title: Werken in cybersecurity: rollen, vaardigheden en certificeringen voor starters
category: security
subcategory: beroep en ontwikkeling
description: Een overzicht van instapfuncties zoals SOC-analist en de certificeringen die daarbij passen.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [CompTIA, Microsoft, Cisco, ISC2]
tags: [loopbaan, soc analist, certificering, vaardigheden, starter]
wp: [B1-K3-W2]
status: general
source: CompTIA | https://www.comptia.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Cybersecurity is geen enkele functie. Dit overzicht helpt je een eerste richting te kiezen en daar gericht ervaring voor op te bouwen. Veel mensen beginnen in systeem- of netwerkbeheer en schuiven daarna door.

## Instaprollen

| Rol | Dagelijks werk | Handige basis |
|---|---|---|
| SOC-analist (niveau 1) | Meldingen beoordelen, vastleggen, doorzetten | Logs, netwerken, Windows |
| Security-beheerder | Hardening, patches, toegangsbeheer | Systeembeheer, scripting |
| IAM-medewerker | Accounts, rechten, MFA | Active Directory, Entra ID |
| Medewerker kwetsbaarhedenbeheer | Scans opvolgen, prioriteren | Risico inschatten, communiceren |
| GRC-medewerker | Beleid, risico's, audits | Schrijven, normen lezen |
| Junior pentester | Toegestane aanvalstests en rapporteren | Sterke technische basis, meestal niet de eerste baan |

## Certificeringen

| Certificering | Aanbieder | Past bij |
|---|---|---|
| Certified in Cybersecurity (CC) | ISC2 | Eerste kennismaking |
| SC-900 | Microsoft | Basisbegrippen in Microsoft-omgevingen |
| Security+ | CompTIA | Brede basis |
| CCNA | Cisco | Netwerkfundament |
| CCNA Cybersecurity (voorheen CyberOps Associate) | Cisco | SOC-werk |
| CySA+ | CompTIA | Analyse, na Security+ |
| SC-200 | Microsoft | Detectie met Sentinel en Defender |
| SC-300 | Microsoft | Identiteit en toegang |

Aanbieders wijzigen namen, codes en kosten regelmatig. Controleer de actuele pagina voordat je iets boekt, en bekijk vacatures in je regio.

## Zelf oefenen

1. Bouw een thuislab met een Windows-server, een client en een Linux-machine.
2. Verzamel logs en probeer een mislukte aanmeldreeks terug te vinden.
3. Gebruik oefenplatforms zoals TryHackMe of Hack The Box.
4. Documenteer elke opdracht: wat zag je, wat deed je en waarom.

Test nooit systemen zonder uitdrukkelijke toestemming; dat is strafbaar en schaadt je loopbaan.

## Controle achteraf

1. Je hebt een rol gekozen en drie vacatures daarvoor vergeleken.
2. Je weet welke vaardigheden je nog mist.
3. Je hebt een leerplan met een certificering en een praktijkproject.
4. Je kunt een uitgevoerd labproject begrijpelijk uitleggen.

---
id: typosquatting-dependency-confusion-pakketten
title: Typosquatting en dependency confusion in pakketregisters zoals npm en PyPI
category: security
subcategory: softwarebeveiliging
description: Hoe aanvallers kwaadaardige pakketten laten installeren en hoe je interne pakketnamen beschermt.
kind: concept
platform: Node.js, Python
difficulty: gemiddeld
tech: [npm, pip, PyPI]
tags: [typosquatting, dependency confusion, supply chain, npm, pypi]
wp: [P2-K2-W2]
status: general
source: npm Docs | https://docs.npmjs.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een pakket installeren is code van een ander uitvoeren, soms al tijdens de installatie. Twee trucs misbruiken de pakketnaam.

| Aanval | Werking |
|---|---|
| Typosquatting | Naam lijkt op een bekend pakket, zoals een verwisselde letter of extra streepje |
| Dependency confusion | Een openbaar pakket krijgt dezelfde naam als jouw interne pakket, vaak met een hoger versienummer, en de installer kiest dat |

## Controleren voor installatie

```bash
npm view <pakket> time maintainers repository.url
```

Let op een zeer recent aangemaakt pakket, onbekende beheerders en een ontbrekende of niet passende broncode. Neem namen over uit de officiële documentatie van het project.

## npm beschermen

1. Geef interne pakketten een eigen scope, bijvoorbeeld `@mijnorg/logger`, en registreer die scope ook openbaar.
2. Koppel de scope aan je eigen register in `.npmrc`:

```text
@mijnorg:registry=https://packages.mijnorg.example/npm/
ignore-scripts=true
```

3. Commit de lockfile en installeer in de pipeline met `npm ci`.
4. Controleer handtekeningen met `npm audit signatures`.

`ignore-scripts` blokkeert installatiescripts, maar sommige pakketten hebben die nodig. Test dat per project.

## Python beschermen

Gebruik niet `--extra-index-url` voor interne pakketten: pip behandelt alle indexen gelijk en kan de hoogste versie van de openbare index kiezen. Gebruik een enkele interne index die openbare pakketten doorgeeft en interne namen nooit extern ophaalt.

```bash
pip install --index-url https://packages.mijnorg.example/simple/ -r requirements.txt
pip install --require-hashes -r requirements.txt
```

Voor de tweede vorm moet `requirements.txt` vaste versies met hashes bevatten, bijvoorbeeld gemaakt met `pip-compile --generate-hashes` uit pip-tools.

## Bij een verdachte installatie

Beschouw het systeem en alle daar bereikbare tokens als gelekt. Isoleer het, trek tokens en sleutels in en onderzoek wat de scripts deden. Alleen het pakket verwijderen is niet genoeg.

## Controle achteraf

1. Interne namen worden aantoonbaar alleen uit het interne register gehaald.
2. Lockfiles of hashes staan in versiebeheer.
3. Nieuwe afhankelijkheden worden in codereview beoordeeld.

---
id: mail-versleutelen-purview-message-encryption
title: E-mail versleutelen met Microsoft Purview Message Encryption
category: security
subcategory: e-mailbeveiliging
description: Versleutelde mail naar externe ontvangers sturen met Versleutelen, Niet doorsturen en mailflowregels.
kind: procedure
platform: Exchange Online, Outlook
difficulty: gemiddeld
tech: [Microsoft Purview, Exchange Online, PowerShell]
tags: [message encryption, purview, versleutelde mail, niet doorsturen, mailflowregel]
wp: [P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Purview Message Encryption stuur je beveiligde berichten naar ontvangers binnen en buiten je organisatie. Externe ontvangers zonder passend account openen het bericht via een webportaal, bijvoorbeeld met een eenmalige code.

## Keuze

| Optie | Gevolg |
|---|---|
| Versleutelen | Bericht is versleuteld; ontvanger kan het in beginsel doorsturen, de beveiliging blijft |
| Niet doorsturen | Versleuteld en doorsturen, kopiëren en afdrukken worden beperkt |

Geen van beide voorkomt dat iemand een foto van het scherm maakt.

## Configuratie controleren

Je hebt een licentie met Message Encryption nodig en een actieve Azure Rights Management-dienst.

```powershell
Connect-ExchangeOnline
Get-IRMConfiguration | Format-List AzureRMSLicensingEnabled
Test-IRMConfiguration -Sender anna@contoso.com -Recipient anna@contoso.com
```

## Handmatig in Outlook

Maak een nieuw bericht, kies onder Opties de knop Versleutelen en selecteer de gewenste beperking. De plaats van de knop verschilt per Outlook-versie.

## Mailflowregel

Deze regel versleutelt externe mail met `[versleutel]` in het onderwerp.

```powershell
New-TransportRule -Name "Extern versleutelen op onderwerp" `
  -SentToScope NotInOrganization `
  -SubjectContainsWords "[versleutel]" `
  -ApplyRightsProtectionTemplate "Encrypt"
```

In het Exchange-beheercentrum kan dit ook onder Mailstroom, Regels. Voor voorwaarden op inhoud, zoals gevoelige informatietypen, kun je een regel of DLP-beleid gebruiken. Test altijd eerst met een kleine groep.

Een trefwoord in het onderwerp hangt af van de gebruiker. Vertrouw daar niet op voor gegevens die altijd beschermd moeten zijn. Het onderwerp zelf wordt niet versleuteld, dus zet daar geen gevoelige informatie in.

## Controle achteraf

1. Een testbericht naar een extern adres kan alleen na verificatie worden gelezen.
2. Bij Niet doorsturen is de knop Doorsturen niet beschikbaar.
3. Mail zonder het trefwoord wordt niet door deze regel geraakt.
4. De berichttracering toont dat de regel is toegepast.

---
id: pseudonimiseren-tokeniseren-anonimiseren-verschil
title: Pseudonimiseren, tokeniseren en anonimiseren: de verschillen en de AVG-status
category: security
subcategory: gegevensbescherming
description: Welke techniek persoonsgegevens echt onherleidbaar maakt en welke onder de AVG blijft vallen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Python, SQL]
tags: [avg, pseudonimiseren, anonimiseren, tokenisatie, privacy]
wp: [P2-K2-W2]
status: general
source: EUR-Lex | https://eur-lex.europa.eu/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De termen worden vaak door elkaar gebruikt, terwijl het verschil bepaalt of de AVG nog geldt.

| Techniek | Terug te herleiden? | AVG |
|---|---|---|
| Pseudonimiseren | Ja, met apart bewaarde aanvullende informatie | Blijft persoonsgegeven (artikel 4 lid 5, overweging 26) |
| Tokeniseren | Ja, via een tokenkluis of sleutel; een vorm van pseudonimiseren | Blijft in beginsel van toepassing |
| Versleutelen | Ja, met de sleutel | Beveiligingsmaatregel, geen anonimisering |
| Anonimiseren | Redelijkerwijs niet meer | Valt buiten de AVG |

Het Hof van Justitie van de EU oordeelde in 2025 (zaak C-413/23 P) dat gepseudonimiseerde gegevens niet in alle gevallen voor elke ontvanger persoonsgegevens zijn: het hangt ervan af of die ontvanger iemand redelijkerwijs kan herleiden. Voor de organisatie die de sleutel heeft, blijven het persoonsgegevens. Laat dit per geval beoordelen door de privacyfunctionaris.

## Toets voor anonimiteit

1. Kun je nog een persoon uit de set halen?
2. Kun je records met andere bronnen koppelen?
3. Kun je eigenschappen over iemand afleiden?

Is een antwoord ja, dan is de set waarschijnlijk niet anoniem. Zeldzame combinaties zoals postcode, geboortedatum en geslacht zijn vaak herleidbaar. Aggregeren, generaliseren (leeftijdsgroep in plaats van geboortedatum) en kleine groepen onderdrukken helpen.

## Hashen is niet anoniem

Een gewone hash van een e-mailadres of klantnummer is te raden door mogelijke waarden te hashen. Een HMAC met geheime sleutel is beter, maar blijft pseudonimiseren.

```python
import hashlib, hmac, os

sleutel = os.environ["PSEUDONIEM_SLEUTEL"].encode()

def pseudoniem(waarde: str) -> str:
    return hmac.new(sleutel, waarde.strip().lower().encode(), hashlib.sha256).hexdigest()
```

Bewaar de sleutel gescheiden van de dataset, met beperkte toegang.

## Controle achteraf

1. Per dataset is vastgelegd welke techniek is gebruikt en waarom.
2. Sleutel of tokenkluis is niet toegankelijk voor de ontvanger van de data.
3. Vrije tekstvelden zijn gecontroleerd op namen en andere identificatie.
4. Een zogenaamd anonieme set is op de drie vragen getoetst en opnieuw beoordeeld als er nieuwe koppelbronnen zijn.

---
id: kubernetes-secrets-versleutelen-etcd
title: Kubernetes Secrets beschermen: waarom base64 geen versleuteling is
category: security
subcategory: container- en cloudbeveiliging
description: Encryption at rest in etcd, RBAC op secrets en externe geheimbeheerders voor Kubernetes.
kind: procedure
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, etcd, kubectl]
tags: [kubernetes, secrets, etcd, encryption at rest, rbac]
wp: [P2-K2-W2]
status: general
source: Kubernetes Documentatie | https://kubernetes.io/docs/concepts/configuration/secret/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De waarden in een Secret zijn alleen base64-gecodeerd. Wie het object mag lezen, kan ze direct terugzetten. Zonder extra configuratie staan ze ook onversleuteld in etcd (beheerde diensten kunnen dit anders regelen).

```bash
kubectl get secret db -n app -o jsonpath='{.data.password}' | base64 -d
```

## Encryption at rest

Voor een zelfbeheerd cluster. Maak eerst een back-up van etcd en test buiten productie. Maak een sleutel met `head -c 32 /dev/urandom | base64`.

```text
apiVersion: apiserver.config.k8s.io/v1
kind: EncryptionConfiguration
resources:
  - resources:
      - secrets
    providers:
      - secretbox:
          keys:
            - name: key1
              secret: <base64-sleutel>
      - identity: {}
```

1. Zet het bestand op elke control-planenode, alleen leesbaar voor root.
2. Geef de kube-apiserver de optie `--encryption-provider-config=<pad>`. Bij kubeadm moet je het pad ook als volume in de static pod koppelen.
3. Herschrijf bestaande Secrets, anders blijven die onversleuteld:

```bash
kubectl get secrets --all-namespaces -o json | kubectl replace -f -
```

Zonder de sleutel zijn de Secrets niet meer te lezen; bewaar een beveiligde kopie. De sleutel staat leesbaar op de node. Een KMS-provider (v2) houdt de hoofdsleutel daarbuiten en heeft de voorkeur.

## Toegang beperken

- Geef `get`, `list` en `watch` op secrets alleen waar nodig; `list` toont ook de inhoud.
- Wie in een namespace Pods mag maken, kan via een Pod ook Secrets uit die namespace lezen.

```bash
kubectl auth can-i list secrets -n app --as=system:serviceaccount:app:default
```

## Externe geheimbeheerders

External Secrets Operator synchroniseert waarden uit een kluis naar Secrets. De Secrets Store CSI Driver koppelt ze als bestanden in de Pod. Bij synchronisatie blijft de beveiliging van Kubernetes Secrets dus belangrijk.

## Controle achteraf

1. Lees een test-Secret rechtstreeks uit etcd met `etcdctl` en de juiste certificaten: de waarde begint met `k8s:enc:secretbox:v1:key1` en is niet leesbaar.
2. De `can-i`-controle geeft `no` voor accounts die geen toegang nodig hebben.
3. Manifesten met echte waarden staan niet in Git.
