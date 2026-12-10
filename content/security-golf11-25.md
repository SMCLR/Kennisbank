---
id: defender-for-identity-ad-aanvallen-detecteren
title: Microsoft Defender for Identity: aanvallen op Active Directory detecteren
category: security
subcategory: Active Directory-beveiliging
description: Legt uit hoe de sensoren van Defender for Identity werken en welke aanvallen op Active Directory ze signaleren.
kind: concept
platform: Windows Server, Microsoft Defender XDR
difficulty: gevorderd
tech: [Microsoft Defender for Identity, Active Directory]
tags: [defender for identity, domeincontroller, dcsync, kerberoasting, laterale beweging]
wp: [P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel aanvallen op Active Directory gebruiken normale protocollen en geldige accounts, waardoor een virusscanner weinig ziet. Defender for Identity (MDI) analyseert het gedrag rond identiteiten en meldt verdachte patronen in de Microsoft Defender-portal.

## Werking van de sensor

De sensor draait op domeincontrollers en eventueel op AD FS-, AD CS- en Entra Connect-servers. Hij bekijkt netwerkverkeer van en naar de server en leest relevante Windows-gebeurtenissen. De cloudservice vergelijkt dit met bekend aanvalsgedrag en met wat normaal is voor een account.

Voorwaarden voor goede dekking:

- Een sensor op **elke** domeincontroller. Een aanvaller kiest anders de controller zonder zicht.
- Geavanceerde auditinstellingen volgens de documentatie, anders ontbreken gebeurtenissen.
- Waar de sensorversie een leesaccount voor de directory vraagt: bij voorkeur een gMSA met minimale rechten.

Controleer op de domeincontroller de services van de klassieke sensor en het huidige auditbeleid:

```powershell
Get-Service AATPSensor, AATPSensorUpdater
auditpol /get /category:*
```

## Wat wordt gesignaleerd

| Fase | Voorbeelden |
|---|---|
| Verkenning | Opvragen van accounts, groepen en sessies via LDAP of SAM-R |
| Inloggegevens buitmaken | Brute force, password spray, Kerberoasting, AS-REP roasting |
| Laterale beweging | Pass-the-hash, pass-the-ticket |
| Domeinovername | DCSync, DCShadow, vermoedelijk gebruik van een golden ticket |

## Opvolgen

1. Open het incident en bekijk bronapparaat, account en doel.
2. Ga na of het legitiem beheer is, zoals een kwetsbaarheidsscanner of een synchronisatieserver die repliceert.
3. Bij een echte aanval: isoleer het bronapparaat, schakel het account uit en reset de inloggegevens.
4. Sluit alleen specifieke, onderzochte uitzonderingen uit. Brede uitsluitingen maken de detectie blind.

Met een lokaas-account (honeytoken-tag) krijg je een signaal zodra iemand een account gebruikt dat niemand hoort te gebruiken.

## Controle achteraf

1. In de portal zijn alle sensoren gezond en staan er geen onopgeloste health-meldingen.
2. Nieuwe domeincontrollers zijn opgenomen in de uitrolprocedure.
3. Meldingen komen aantoonbaar bij een persoon of team aan.

---
id: intel-amt-vpro-beheer-risico
title: Intel AMT en vPro: beheer op afstand als beveiligingsrisico
category: security
subcategory: hardening
description: Beschrijft wat out-of-band-beheer met Intel AMT kan en hoe je het veilig configureert of uitschakelt.
kind: procedure
platform: Windows, UEFI, Intel vPro
difficulty: gemiddeld
tech: [Intel AMT, PowerShell]
tags: [amt, vpro, out-of-band, firmware, hardening]
wp: [B1-K2-W2]
status: general
source: Intel | https://www.intel.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Intel Active Management Technology (AMT) zit in veel zakelijke pc's met vPro en draait in de beheerfirmware van de chipset, los van het besturingssysteem. Een verkeerd ingestelde of vergeten AMT geeft een aanvaller controle onder Windows door.

## Wat AMT kan

- Aan, uit en herstarten, ook als het besturingssysteem niet draait (met netvoeding en netwerk).
- Het scherm overnemen (KVM, op systemen die dit ondersteunen).
- Opstarten van een image op afstand (opslagomleiding) en seriële console over het netwerk.

AMT gebruikt onder meer TCP-poorten 16992 tot en met 16995, plus 623 en 664. Dit verkeer wordt door de firmware afgehandeld: **Windows Firewall houdt het niet tegen**.

## Inventariseren

Test vanaf een andere computer in hetzelfde netwerk:

```powershell
foreach ($poort in 16992, 16993) {
  Test-NetConnection -ComputerName pc-001 -Port $poort |
    Select-Object ComputerName, RemotePort, TcpTestSucceeded
}
```

Een open poort wijst op geconfigureerde AMT. Een gesloten poort bewijst niet dat het in de firmware uit staat.

## Niet nodig: uitschakelen

1. Maak AMT ongedaan geconfigureerd (unprovision) via MEBx of de beheertool.
2. Zet AMT uit in de UEFI-instellingen of MEBx, als de fabrikant dat aanbiedt.
3. Leg dit vast in het standaard UEFI-profiel voor nieuwe apparaten.

Alleen de Windows-service LMS stoppen schakelt AMT zelf niet uit.

## Wel nodig: veilig inrichten

| Maatregel | Reden |
|---|---|
| Uniek sterk MEBx-wachtwoord, nooit de fabriekswaarde | Voorkomt overname bij fysieke toegang |
| TLS inschakelen | Beheerverkeer is niet leesbaar |
| Gebruikerstoestemming voor KVM waar passend | Meekijken gebeurt niet ongemerkt |
| AMT-poorten alleen vanuit het beheernetwerk, via netwerk-ACL's | Beperkt wie de interface bereikt |
| Firmware bijwerken via de pc-fabrikant | Er zijn ernstige lekken geweest, zoals CVE-2017-5689 |

Beperk ook verkeer binnen hetzelfde VLAN; een ACL op de router alleen doet dat niet.

## Controle achteraf

1. Herhaal de poorttest vanuit een gebruikersnetwerk: de verbinding moet mislukken.
2. Controleer bij een steekproef de UEFI-instelling.
3. De inventaris vermeldt per model of AMT uit staat of beheerd wordt, en door wie.

---
id: nummerspoofing-telefoon-sms-afzender
title: Spoofing van telefoonnummers en sms-afzendernamen herkennen
category: security
subcategory: social engineering
description: Legt uit waarom een bekend nummer of een bekende afzendernaam niets bewijst en hoe je medewerkers daarop voorbereidt.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Telefonie, Sms]
tags: [spoofing, nummerweergave, smishing, vishing, terugbellen]
wp: [P2-K2-W2, B1-K1-W3]
status: general
source: Fraudehelpdesk | https://www.fraudehelpdesk.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het nummer of de naam op het scherm is informatie die de verzendende kant aanlevert. Het is geen identiteitsbewijs. Dit artikel helpt medewerkers en de servicedesk om daar niet op te vertrouwen.

## Hoe het werkt

- **Bellen:** een beller of diens telefonieaanbieder kan een ander nummer als nummerweergave meesturen. Providers blokkeren een deel hiervan, niet alles.
- **Sms:** de afzender kan vaak een naam in letters zijn. Een valse sms met dezelfde naam kan in dezelfde berichtenreeks verschijnen als echte berichten.
- **Gevolg:** ook een nummer dat in je contacten staat, toont mogelijk gewoon de contactnaam.

Spoofing is iets anders dan sim-swapping: daarbij neemt de aanvaller het nummer echt over en ontvangt hij ook de berichten.

## Signalen

| Signaal | Voorbeeld |
|---|---|
| Spoed of dreiging | "Uw rekening wordt nu geblokkeerd" |
| Vraag om codes of wachtwoorden | Lees de code uit de sms even voor |
| Vraag om iets te installeren | Programma voor meekijken op afstand |
| Verzoek om geheimhouding | "Vertel dit nog niet aan uw leidinggevende" |
| Link met inlogpagina | Afwijkend of verkort webadres |

Ontbreken deze signalen, dan is het bericht nog niet bewezen echt.

## Werkafspraak: verifiëren via een eigen kanaal

1. Hang op of reageer niet.
2. Zoek het nummer zelf op in de interne telefoonlijst, op het contract of op de officiële website.
3. Bel daarop terug. Gebruik niet de terugbelknop of een nummer uit het bericht.
4. Meld de poging bij de servicedesk, ook als je niets hebt gedaan.

Voor de servicedesk geldt hetzelfde: nummerweergave is nooit voldoende om een wachtwoord of MFA-methode te herstellen.

## Voorbereiden van medewerkers

- Oefen een kort antwoord: "Ik bel u terug via ons eigen nummer."
- Leg vast welke vragen de eigen IT-afdeling nooit stelt, zoals naar een wachtwoord of MFA-code.
- Spreek af dat ophangen mag, ook als de beller zich als directeur voorstelt.
- Straf melders niet; een snelle melding beschermt collega's.

## Als er al iets is gedeeld

Wijzig het wachtwoord, trek actieve sessies in, verwijder onbekende MFA-methoden en neem bij betaalgegevens direct contact op met de bank.

## Controle achteraf

1. Medewerkers weten waar het officiële nummer staat en waar ze melden.
2. De servicedeskprocedure bevat een verificatiestap die niet op nummerweergave leunt.
3. Gemelde nummers en teksten zijn vastgelegd en gebruikt in een waarschuwing aan collega's.

---
id: cwe-top-25-softwarezwakheden
title: CWE en de CWE Top 25: zwakheden in software categoriseren
category: security
subcategory: kwetsbaarheidsbeheer
description: Legt het verschil uit tussen CWE en CVE en laat zien hoe de Top 25 helpt bij ontwikkelen en testen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [CWE, Semgrep, Bandit]
tags: [cwe, cve, top 25, secure coding, statische analyse]
wp: [B1-K2-W1]
status: general
source: MITRE CWE | https://cwe.mitre.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met CWE (Common Weakness Enumeration) benoem je het **soort** fout in software of hardware. Zo kun je oorzaken tellen, trainen en testen in plaats van alleen losse meldingen af te werken.

## CWE tegenover CVE

| | CWE | CVE |
|---|---|---|
| Beschrijft | Een type zwakheid | Een specifieke kwetsbaarheid in een product |
| Voorbeeld | CWE-89, SQL-injectie | Eén lek in een bepaalde versie van een webapplicatie |
| Actie | Ontwerp- en codeerregels aanpassen | Patchen of mitigeren |

Een CVE-record verwijst vaak naar een of meer CWE's.

## De CWE Top 25

MITRE publiceert jaarlijks een rangschikking van de gevaarlijkste zwakheden, berekend uit gepubliceerde CVE's. Posities verschuiven per jaar. Voorbeelden die er geregeld in staan:

| CWE | Zwakheid | Verdediging |
|---|---|---|
| CWE-79 | Cross-site scripting | Uitvoer coderen per context |
| CWE-89 | SQL-injectie | Geparametriseerde query's |
| CWE-22 | Path traversal | Paden normaliseren en begrenzen |
| CWE-78 | OS-commando-injectie | Geen shell met gebruikersinvoer |
| CWE-787 | Schrijven buiten buffergrenzen | Geheugenveilige taal, grenscontroles |
| CWE-862 | Ontbrekende autorisatie | Controle op de server bij elk verzoek |

## Gebruik in de praktijk

1. Neem de Top 25 als checklist bij code review en kies de items die bij je techniek passen.
2. Laat een statische analyse draaien. De meldingen bevatten vaak CWE-nummers.

```bash
semgrep scan --config auto src/
bandit -r src/
```

3. Schrijf per terugkerende CWE een test. Voorbeeld voor CWE-89 in Python:

```python
# Fout: invoer wordt onderdeel van de SQL-tekst
cur.execute("SELECT * FROM klanten WHERE naam = '" + naam + "'")

# Goed: invoer gaat als parameter mee
cur.execute("SELECT * FROM klanten WHERE naam = ?", (naam,))
```

4. Tel per kwartaal welke CWE's het vaakst voorkomen en stem training daarop af.

De Top 25 is geen volledige norm. Een zwakheid buiten de lijst kan in jouw toepassing het grootste risico zijn.

## Controle achteraf

1. Bevindingen in het issuesysteem hebben een CWE-nummer.
2. Voor de meest voorkomende CWE's bestaat een regel, test of reviewpunt.
3. Een herstelde fout wordt door een herhaalde scan en een test niet meer aangetroffen.

---
id: vex-misbruikbaarheid-kwetsbaarheden-sbom
title: VEX: vastleggen of een kwetsbaarheid in een product echt misbruikbaar is
category: security
subcategory: kwetsbaarheidsbeheer
description: Laat zien hoe VEX-verklaringen ruis in de resultaten van SBOM-scans verminderen zonder risico's te verbergen.
kind: procedure
platform: Linux, Windows, containers
difficulty: gevorderd
tech: [OpenVEX, Trivy, CycloneDX]
tags: [vex, sbom, openvex, triage, kwetsbaarheidsscan]
wp: [P2-K2-W2]
status: general
source: CISA | https://www.cisa.gov/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een SBOM-scan meldt elke bekende CVE in elk onderdeel, ook als de kwetsbare code nooit wordt uitgevoerd. VEX (Vulnerability Exploitability eXchange) legt machineleesbaar vast wat de producent of beheerder heeft beoordeeld.

## De vier statussen

| Status | Betekenis |
|---|---|
| `not_affected` | Niet getroffen; met onderbouwing |
| `affected` | Getroffen; geef aan wat de gebruiker moet doen |
| `fixed` | In deze versie hersteld |
| `under_investigation` | Nog in onderzoek |

Onderbouwingen bij `not_affected` zijn onder meer `component_not_present`, `vulnerable_code_not_present` en `vulnerable_code_not_in_execute_path`. VEX bestaat onder meer als OpenVEX, als CSAF-profiel en binnen CycloneDX.

## Voorbeeld in OpenVEX

De CVE en productnamen zijn fictief. Sla dit op als `vex.openvex.json`.

```json
{
  "@context": "https://openvex.dev/ns/v0.2.0",
  "@id": "https://voorbeeld.example/vex/2026-001",
  "author": "Beheerteam",
  "timestamp": "2026-12-01T10:00:00Z",
  "version": 1,
  "statements": [
    {
      "vulnerability": { "name": "CVE-2099-0001" },
      "products": [
        {
          "@id": "pkg:generic/voorbeeld-app@2.4.0",
          "subcomponents": [ { "@id": "pkg:npm/voorbeeld-lib@1.0.0" } ]
        }
      ],
      "status": "not_affected",
      "justification": "vulnerable_code_not_in_execute_path"
    }
  ]
}
```

## Toepassen bij het scannen

```bash
trivy sbom --vex vex.openvex.json --show-suppressed sbom.cdx.json
```

De identificaties (purl) moeten overeenkomen met die in de SBOM, anders filtert VEX niets. Controleer met `--show-suppressed` wat onderdrukt is.

## Werkafspraken

1. Onderbouw elke `not_affected` met onderzoek en noem een verantwoordelijke.
2. Koppel een verklaring aan een specifieke productversie.
3. Beoordeel opnieuw bij een nieuwe release, gewijzigde configuratie of nieuw misbruik.
4. Vertrouw externe VEX alleen als herkomst en integriteit controleerbaar zijn.

VEX is een verklaring, geen patch. Plan updates van onderdelen alsnog in.

## Controle achteraf

1. De onderdrukte meldingen zijn precies de beoordeelde combinaties van CVE en onderdeel.
2. Een andere CVE in hetzelfde onderdeel verschijnt nog steeds.
3. Het VEX-bestand staat in versiebeheer met reden en datum.

---
id: csaf-beveiligingsadviezen-automatisch-verwerken
title: CSAF: machineleesbare beveiligingsadviezen automatisch verwerken
category: security
subcategory: kwetsbaarheidsbeheer
description: Legt het CSAF-formaat uit en hoe je leveranciersadviezen automatisch met je assets matcht.
kind: script
platform: Windows PowerShell, Linux
difficulty: gevorderd
tech: [CSAF, PowerShell]
tags: [csaf, security advisory, automatisering, assetinventaris, cpe]
wp: [P2-K2-W2]
status: general
source: OASIS | https://www.oasis-open.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

CSAF (Common Security Advisory Framework) is een OASIS-standaard voor beveiligingsadviezen in JSON. Een script kan daarmee bepalen of een advies jouw apparatuur of software raakt, in plaats van dat iemand pdf's en webpagina's leest.

## Opbouw van een advies

| Onderdeel | Inhoud |
|---|---|
| `document` | Titel, uitgever, TLP-label, tracking-ID en versie |
| `product_tree` | Producten met een intern `product_id`, soms met CPE of purl |
| `vulnerabilities` | CVE, scores, `product_status` en herstelmaatregelen |

Het profiel in `document.category` geeft aan of het een advies, VEX of informatief bericht is.

## Adviezen vinden

Een aanbieder publiceert een `provider-metadata.json`, doorgaans onder `/.well-known/csaf/`, of verwijst ernaar in `security.txt`. Met tooling zoals `csaf_downloader` uit het gocsaf-project haal je adviezen op en controleer je ze.

## Matchen met assets

Maak `assets.csv` met de kolommen `naam` en `cpe`.

```powershell
function Get-CsafProduct($node) {
    if ($node.product) { $node.product }
    foreach ($b in $node.branches) { Get-CsafProduct $b }
}

$assets = Import-Csv .\assets.csv
foreach ($file in Get-ChildItem .\adviezen -Filter *.json -Recurse) {
    $adv = Get-Content $file.FullName -Raw -Encoding UTF8 | ConvertFrom-Json
    $geraakt = $adv.vulnerabilities.product_status.known_affected
    $producten = @(Get-CsafProduct $adv.product_tree) + $adv.product_tree.full_product_names

    foreach ($p in $producten | Where-Object { $_.product_id -in $geraakt }) {
        foreach ($a in $assets | Where-Object { $_.cpe -eq $p.product_identification_helper.cpe -and $_.cpe }) {
            [pscustomobject]@{ Advies = $adv.document.tracking.id; Asset = $a.naam; Product = $p.name }
        }
    }
}
```

## Beperkingen

- Dit voorbeeld matcht alleen exacte CPE's. Versiereeksen en purl vragen extra logica.
- Bij `relationships` (bijvoorbeeld firmware op een apparaat) verwijst `product_status` naar een samengesteld ID. Volg dan `product_reference` en `relates_to_product_reference`.
- Geen treffer betekent niet automatisch veilig: ontbrekende CPE's geven stille missers. Rapporteer die adviezen apart voor handmatige beoordeling.

## Controle achteraf

1. Test met een asset waarvan je zeker weet dat een advies hem noemt; die moet verschijnen.
2. Het aantal verwerkte, mislukte en niet te matchen bestanden wordt gelogd.
3. Bij een nieuwe versie van een advies (`tracking.version`) wordt de beoordeling herhaald.

---
id: afwezigheidsberichten-informatielek-aanvallers
title: Afwezigheidsberichten als informatiebron voor aanvallers
category: security
subcategory: social engineering
description: Beschrijft welke informatie automatische antwoorden prijsgeven en hoe je daar beleid voor maakt.
kind: procedure
platform: Exchange Online, Outlook
difficulty: beginner
tech: [Exchange Online, PowerShell]
tags: [out of office, afwezigheidsbericht, verkenning, ceo-fraude, beleid]
wp: [P2-K2-W2, B1-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een automatisch antwoord gaat naar iedereen die mailt, mogelijk ook naar een aanvaller die adressen test. Met een goed bericht en passende instellingen geef je niet meer weg dan nodig.

## Wat een bericht verraadt

| Informatie | Mogelijk misbruik |
|---|---|
| Het antwoord zelf | Het adres bestaat en wordt gebruikt |
| Begin- en einddatum | Fraude plannen terwijl controle lastig is |
| Reisbestemming | Geloofwaardig noodverhaal |
| Naam en nummer van vervanger | Nieuw doelwit en een naam om te misbruiken |
| Handtekening met functie | Organogram opbouwen |

## Voorbeeldtekst voor extern

```text
Dank voor uw bericht. Ik kan nu niet direct reageren.
Voor dringende zaken kunt u contact opnemen via het algemene nummer
of info@voorbeeld.example.
```

Intern mag de tekst uitgebreider zijn, met vervanger en terugkeerdatum.

## Instellen en controleren

Maak verbinding met `Connect-ExchangeOnline`. Overzicht van mailboxen die iedereen extern antwoorden:

```powershell
Get-EXOMailbox -ResultSize Unlimited -RecipientTypeDetails UserMailbox |
  ForEach-Object { Get-MailboxAutoReplyConfiguration -Identity $_.UserPrincipalName } |
  Where-Object { $_.AutoReplyState -ne 'Disabled' -and $_.ExternalAudience -eq 'All' } |
  Select-Object MailboxOwnerId, AutoReplyState, EndTime
```

Externe antwoorden voor één gebruiker beperken tot contactpersonen:

```powershell
Set-MailboxAutoReplyConfiguration -Identity j.jansen@voorbeeld.example -ExternalAudience Known
```

Organisatiebreed kun je afwezigheidsantwoorden naar externe domeinen blokkeren. Dit raakt ook klanten die een antwoord verwachten, dus stem het eerst af.

```powershell
Set-RemoteDomain -Identity Default -AllowedOOFType None
```

## Beleid opstellen

1. Bepaal per rol: geen extern antwoord, alleen contacten of iedereen. Denk vooral aan directie, financiën, HR en beheerders.
2. Geef een standaardtekst voor intern en extern.
3. Verbied privégegevens, reisdetails en mobiele nummers in externe teksten.
4. Leg vast dat betaalverzoeken tijdens afwezigheid altijd via een tweede persoon en kanaal worden gecontroleerd.

## Controle achteraf

1. Stuur een testmail vanaf een extern adres en controleer wat je ontvangt.
2. Herhaal het overzicht vóór vakantieperiodes.
3. Medewerkers weten waar de standaardtekst staat.

---
id: whatsapp-kaping-vriend-in-nood-fraude
title: WhatsApp-accounts kapen via verificatiecodes en vriend-in-noodfraude
category: security
subcategory: social engineering
description: Legt uit hoe accountovernames via berichtenapps werken en hoe je ze voorkomt met tweestapsverificatie.
kind: procedure
platform: Android, iOS
difficulty: beginner
tech: [WhatsApp]
tags: [whatsapp, verificatiecode, accountovername, vriend in nood, tweestapsverificatie]
wp: [P2-K2-W2, B1-K1-W3]
status: general
source: WhatsApp Helpcentrum | https://faq.whatsapp.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Oplichters nemen een account over of doen zich voor als een bekende en vragen snel geld. Dit artikel helpt gebruikers dat te voorkomen en te herstellen.

## Drie werkwijzen

| Werkwijze | Wat er gebeurt |
|---|---|
| Code ontfutselen | De aanvaller registreert jouw nummer en vraagt je de ontvangen 6-cijferige code door te sturen, vaak "per ongeluk naar jou gestuurd" |
| Apparaat koppelen | Je wordt verleid een QR-code te scannen of koppelcode in te voeren; de aanvaller leest mee |
| Nieuw nummer | "Hoi mam, dit is mijn nieuwe nummer", gevolgd door een dringende rekening |

Bij een overgenomen account zien contacten berichten van jouw eigen naam en nummer.

## Voorkomen

1. Deel nooit een verificatiecode, met niemand.
2. Zet tweestapsverificatie aan: Instellingen > Account > Verificatie in twee stappen. Kies een niet voor de hand liggende pincode en voeg een e-mailadres toe.
3. Controleer geregeld het onderdeel Gekoppelde apparaten en meld onbekende apparaten af.
4. Stel een eigen voicemailpincode in, zodat niemand een ingesproken code kan afluisteren.
5. Vergrendel de telefoon met een sterke code.

## Bij een geldverzoek

Bel de persoon op het nummer dat je al had, of stel een vraag die alleen die persoon kan beantwoorden. Betaal niet zolang je de stem niet hebt geverifieerd, en vertrouw een spraakbericht niet als bewijs.

## Account terughalen

1. Open WhatsApp op je eigen telefoon en registreer je nummer opnieuw met de code die je per sms ontvangt. De ander wordt dan afgemeld.
2. Vraagt de app om een tweestapspincode die jij niet hebt ingesteld, dan heeft de aanvaller die gezet. Je moet dan mogelijk 7 dagen wachten voordat je zonder pincode verder kunt.
3. Waarschuw contacten via een ander kanaal dat zij niet moeten betalen.
4. Zet daarna direct een eigen pincode.

Is er betaald: bel meteen de bank, bewaar screenshots en rekeningnummer, doe aangifte bij de politie en meld het bij de Fraudehelpdesk. Gebeurde dit op een zakelijk toestel, meld het ook intern, want klantcontacten kunnen zijn ingezien.

## Controle achteraf

1. Tweestapsverificatie staat aan.
2. Onder Gekoppelde apparaten staan alleen eigen apparaten.
3. Contacten zijn gewaarschuwd.

---
id: nsrl-bekende-bestanden-uitfilteren
title: Bekende goede bestanden uitfilteren met de NSRL-hashset
category: security
subcategory: forensisch onderzoek
description: Laat zien hoe hashlijsten van standaardsoftware het aantal te onderzoeken bestanden verkleinen.
kind: script
platform: Windows, Linux
difficulty: gevorderd
tech: [NSRL, Python, SQLite]
tags: [nsrl, hashset, forensisch onderzoek, sha256, triage]
wp: [P2-K2-W2]
status: general
source: NIST | https://www.nist.gov/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een schijfkopie bevat veel bestanden van besturingssysteem en standaardprogramma's. De National Software Reference Library (NSRL) van NIST publiceert hashwaarden van zulke software, de Reference Data Set (RDS). Bestanden met een overeenkomende hash kun je tijdens de eerste ronde wegfilteren.

## Wat een treffer betekent

| Resultaat | Conclusie |
|---|---|
| Hash staat in de RDS | Inhoud is bekend uit gepubliceerde software |
| Hash staat er niet in | Onbekend, niet per definitie verdacht |

"Bekend" is niet hetzelfde als "onschuldig". De set kan ook hacktools bevatten, en een legitiem programma kan misbruikt zijn.

## Werkwijze

1. Werk op een geverifieerde kopie die alleen-lezen is aangekoppeld, nooit op het origineel.
2. Download de passende RDS-set (versie 3 is een SQLite-database) en noteer versie en datum.
3. Hash de bestanden en vergelijk. Dit script gebruikt Python 3.11 of nieuwer en leest de database één keer door.

```python
import hashlib
import sqlite3
import sys
from pathlib import Path

bewijs = {}
for pad in Path(sys.argv[2]).rglob("*"):
    if pad.is_file() and not pad.is_symlink():
        with pad.open("rb") as f:
            h = hashlib.file_digest(f, "sha256").hexdigest().upper()
        bewijs.setdefault(h, []).append(pad)

db = sqlite3.connect(f"file:{sys.argv[1]}?mode=ro", uri=True)
bekend = {h.upper() for (h,) in db.execute("SELECT sha256 FROM FILE") if h.upper() in bewijs}

for h, paden in bewijs.items():
    if h not in bekend:
        for pad in paden:
            print(f"{h}\t{pad}")
```

```bash
python3 nsrl_filter.py RDS.db /mnt/bewijs > onbekend.tsv
```

In tools zoals Autopsy kun je een NSRL-set als lijst met bekende bestanden gebruiken in de hash lookup.

## Aandachtspunten

- Eén gewijzigde byte geeft een andere hash. Een geïnfecteerd systeembestand valt daardoor juist op.
- Kwaadwillig gebruik van standaardtools (zoals PowerShell) filter je weg. Onderzoek logboeken en uitvoeringssporen apart.
- Verwijder niets uit het bewijs; filteren is alleen een weergave.

## Controle achteraf

1. Een bekend bestand uit de set verdwijnt uit de uitvoer en een zelfgemaakt testbestand blijft staan.
2. Totaal, bekend en onbekend aantal zijn vastgelegd, met de RDS-versie.
3. De hash van de schijfkopie is na het onderzoek ongewijzigd.

---
id: mobiele-telefoon-onderzoek-veiligstellen
title: Mobiele telefoons bij een onderzoek: veiligstellen, isoleren en wat je zelf niet doet
category: security
subcategory: forensisch onderzoek
description: Beschrijft de eerste handelingen met een telefoon als bewijsstuk zonder gegevens te verliezen.
kind: procedure
platform: Android, iOS
difficulty: gemiddeld
tech: [Android, iOS, Microsoft Intune]
tags: [mobiel forensisch, bewijs, faraday, chain of custody, remote wipe]
wp: [P2-K2-W2]
status: general
source: NIST CSRC | https://csrc.nist.gov/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een telefoon verandert voortdurend en kan op afstand worden gewist. Als eerste behandelaar bewaar je de toestand; het uitlezen laat je aan een deskundige over.

## Voor je begint

Stel vast wie opdracht geeft en op welke grond je het toestel mag innemen, zeker bij privételefoons. Bij een mogelijk strafbaar feit schakel je eerst de politie in via de verantwoordelijke binnen de organisatie.

## Eerste handelingen

1. Noteer datum, tijd, plaats, houder, merk, model en zichtbare schade.
2. Fotografeer het toestel en het scherm zoals je ze aantreft.
3. Staat het **aan**, laat het aan. Na uitschakelen of herstarten zijn veel gegevens moeilijker toegankelijk tot de eerste ontgrendeling.
4. Staat het **uit**, laat het uit.
5. Isoleer van netwerken: bij voorkeur in een Faraday-tas. Gebruik je vliegtuigstand, controleer dan dat ook wifi en bluetooth uit staan en noteer de handeling.
6. Houd een aanstaand toestel van stroom voorzien, met de powerbank in dezelfde tas. Een kabel naar buiten kan als antenne werken.
7. Vraag de houder vrijwillig om de toegangscode als het beleid dit toestaat, en bewaar die afgeschermd.
8. Draag het snel over. Sommige recente toestellen herstarten na langere inactiviteit vanzelf.

## Wat je niet doet

| Niet doen | Reden |
|---|---|
| Pincodes raden | Vertraging of automatisch wissen |
| Door apps, berichten of foto's bladeren | Wijzigt gegevens en raakt privacy |
| Updates, apps of eigen tools installeren | Overschrijft sporen |
| Simkaart of geheugenkaart zomaar verwijderen | Kan het toestel vergrendelen of toestand wijzigen |
| In Intune wissen of buiten gebruik stellen | Vernietigt het bewijs |

Bij verlies of diefstal is op afstand wissen vaak juist de goede keuze. Bij een onderzoek niet. Controleer daarom of een automatische wisactie of eerder aangevraagde wipe nog openstaat, en laat de incidentverantwoordelijke beslissen. Denk ook aan cloudsynchronisatie: veiligstellen van accountgegevens en logboeken is een aparte stap.

## Overdracht

Leg elke overdracht vast met naam, tijdstip, handtekening en zegelnummer.

## Controle achteraf

1. Het formulier voor chain of custody sluit zonder gaten aan.
2. Iedere handeling aan het toestel is genoteerd, ook foutjes.
3. Het toestel is geïsoleerd, verzegeld en alleen toegankelijk voor bevoegden.
