---
id: cloud-auditlogs-activity-log-cloudtrail
title: Cloud-auditlogs gebruiken: Azure Activity Log en AWS CloudTrail
category: security
subcategory: cloud en Microsoft 365
description: Wat Azure Activity Log en AWS CloudTrail vastleggen, hoe lang gegevens bewaard blijven en hoe je een verdachte wijziging terugvindt.
kind: procedure
platform: Microsoft Azure, AWS
difficulty: gemiddeld
tech: [Azure Activity Log, AWS CloudTrail]
tags: [auditlog, activity log, cloudtrail, cloudbeveiliging, wijzigingen traceren]
wp: [P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Achterhalen wie in de cloud wat heeft gewijzigd, vanaf welk adres en of het is gelukt.

## Wat leggen ze vast?

| Onderdeel | Azure Activity Log | AWS CloudTrail |
|---|---|---|
| Inhoud | Beheeracties op abonnementsniveau | Management events (API-aanroepen) |
| Standaard niet | Leesacties en acties binnen een resource | Data events, zoals S3-objecttoegang |
| Standaard bewaard | 90 dagen | 90 dagen in Event history, per regio |
| Langer bewaren | Diagnostic setting naar Log Analytics, opslag of Event Hub | Trail naar een S3-bucket |

Aanmeldingen bij Azure staan niet in de Activity Log maar in de Entra ID sign-in logs.

## Verdachte wijziging terugvinden in Azure

```bash
az monitor activity-log list --offset 7d --max-events 500 \
  --query "[].{tijd:eventTimestamp, wie:caller, actie:operationName.value, status:status.value, doel:resourceId}" \
  --output table
```

Let op acties als `Microsoft.Authorization/roleAssignments/write`, wijzigingen in netwerkbeveiligingsregels en het verwijderen van diagnostic settings.

## Verdachte wijziging terugvinden in AWS

```bash
aws cloudtrail lookup-events --region eu-west-1 \
  --lookup-attributes AttributeKey=EventName,AttributeValue=AuthorizeSecurityGroupIngress \
  --max-results 20
```

Je kunt per zoekopdracht op één kenmerk filteren, bijvoorbeeld `EventName`, `Username` of `AccessKeyId`. Zoek ook op `CreateAccessKey`, `AttachUserPolicy`, `StopLogging` en `DeleteTrail`. Gebeurtenissen van globale diensten zoals IAM vind je in `us-east-1`.

## Werkwijze bij een bevinding

1. Noteer tijdstip (UTC), identiteit, bron-IP en doelresource.
2. Exporteer de gebeurtenissen voordat de bewaartermijn verloopt.
3. Leg ze naast het wijzigingsregister: was er een geplande change?
4. Geen verklaring? Behandel het als incident en trek sessies en sleutels in.

## Controle achteraf

1. Activity Log en CloudTrail worden centraal en langer dan 90 dagen opgeslagen.
2. De CloudTrail-trail geldt voor alle regio's en heeft log file validation aan.
3. Slechts enkele beheerders kunnen de logopslag wijzigen.
4. Er is een melding ingesteld op het uitschakelen of verwijderen van logging.

---
id: nist-csf-2-functies
title: NIST Cybersecurity Framework 2.0: de zes functies toegepast
category: security
subcategory: beleid en governance
description: De zes functies van NIST CSF 2.0 uitgelegd met voorbeelden uit het dagelijkse IT-beheer.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [NIST CSF]
tags: [nist, csf, governance, risicobeheer, framework]
wp: [P2-K2-W2]
status: general
source: NIST Cybersecurity Framework | https://www.nist.gov/cyberframework | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe het NIST Cybersecurity Framework (CSF) 2.0, uit 2024, beveiligingswerk ordent, en je eigen beheertaken daarin kunnen plaatsen. Het framework is vrijwillig en er bestaat geen certificaat voor.

## De zes functies

| Functie | Kernvraag | Voorbeeld uit IT-beheer |
|---|---|---|
| Govern (GV) | Wie beslist en hoeveel risico accepteren we? | Beleid, rollen, eisen aan leveranciers |
| Identify (ID) | Wat hebben we en welke risico's lopen we? | Asset- en softwareregister, risicoanalyse |
| Protect (PR) | Hoe beperken we de kans op schade? | MFA, hardening, patchen, versleuteling, training |
| Detect (DE) | Hoe merken we dat er iets misgaat? | Centrale logging, EDR-meldingen, monitoring |
| Respond (RS) | Wat doen we bij een incident? | Incidentprocedure, isoleren, communiceren |
| Recover (RC) | Hoe herstellen we de dienstverlening? | Herstel uit back-up, controle en terugkoppeling |

Govern is nieuw ten opzichte van versie 1.1 en stuurt de andere vijf aan. De functies zijn geen volgorde van stappen: ze lopen tegelijk.

## Profielen en tiers

- Een **Current Profile** beschrijft wat je nu bereikt, een **Target Profile** wat je wilt bereiken.
- Het verschil tussen beide is je verbeterplan.
- **Tiers** 1 tot en met 4 (Partial, Risk Informed, Repeatable, Adaptive) typeren hoe volwassen het risicobeheer is.

## Toepassen op een voorbeeld: ransomware

1. GV: de directie legt vast dat herstel van de administratie binnen een dag moet lukken.
2. ID: je weet op welke server de administratie draait en wat ervan afhangt.
3. PR: beheeraccounts hebben MFA en back-ups zijn onveranderbaar.
4. DE: een melding op massale bestandswijzigingen.
5. RS: het getroffen systeem gaat van het netwerk.
6. RC: herstellen en testen, daarna de les verwerken.

## Aan de slag

Kies per functie drie uitkomsten die voor jouw organisatie het belangrijkst zijn. Geef elk een eigenaar, bewijs (rapport, ticket, instelling) en een streefdatum.

## Controle achteraf

1. Elke functie heeft minimaal één eigenaar.
2. Het verschil tussen huidig en gewenst profiel staat op een actielijst.
3. Er is een datum waarop het profiel opnieuw wordt beoordeeld.

---
id: cis-controls-v8-implementation-groups
title: CIS Controls v8 en Implementation Groups voor een kleine organisatie
category: security
subcategory: beleid en governance
description: De achttien CIS Controls en hoe Implementation Group 1 een haalbare startset vormt.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [CIS Controls]
tags: [cis controls, ig1, basishygiene, maatregelen, kleine organisatie]
wp: [P2-K2-W2]
status: general
source: Center for Internet Security | https://www.cisecurity.org/controls | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een geprioriteerde lijst maatregelen kiezen die past bij de omvang van de organisatie. De CIS Controls v8 bestaan uit 18 controls, onderverdeeld in concrete safeguards. Ze zijn iets anders dan de CIS Benchmarks, die instellingen per product voorschrijven.

## De achttien controls

| Nr. | Onderwerp | Nr. | Onderwerp |
|---|---|---|---|
| 1 | Inventaris van apparatuur | 10 | Malwarebescherming |
| 2 | Inventaris van software | 11 | Dataherstel |
| 3 | Gegevensbescherming | 12 | Beheer netwerkinfrastructuur |
| 4 | Veilige configuratie | 13 | Netwerkmonitoring en verdediging |
| 5 | Accountbeheer | 14 | Bewustzijn en training |
| 6 | Toegangsbeheer | 15 | Beheer van dienstverleners |
| 7 | Kwetsbaarhedenbeheer | 16 | Beveiliging van applicatiesoftware |
| 8 | Auditlogbeheer | 17 | Incidentrespons |
| 9 | E-mail en webbrowser | 18 | Penetratietesten |

## Implementation Groups

| Groep | Bedoeld voor | Omvang |
|---|---|---|
| IG1 | Kleine organisatie met weinig eigen securitykennis | 56 safeguards, de basishygiëne |
| IG2 | Organisatie met IT-personeel en gevoeliger gegevens | IG1 plus 74 |
| IG3 | Organisatie met specialisten en hoge risico's | alle 153 |

De groepen bouwen op elkaar voort. Niet elke control heeft safeguards in IG1: bij 13, 16 en 18 begint het pas bij IG2.

## Haalbare start

1. Maak een lijst van apparaten, software en accounts (controls 1, 2 en 5).
2. Zet MFA aan op externe toegang en beheeraccounts (control 6).
3. Regel automatisch patchen en een vaste standaardconfiguratie (4 en 7).
4. Richt back-ups in met een gescheiden kopie en test het herstel (11).
5. Geef medewerkers korte, herhaalde training (14).
6. Leg vast wie je belt bij een incident (17).

Houd per safeguard bij: status (niet, deels, volledig), eigenaar, bewijs en streefdatum. Download de officiële lijst bij CIS; de nummering van safeguards kan per versie verschuiven.

## Controle achteraf

1. Alle IG1-safeguards zijn beoordeeld, ook de niet uitgevoerde.
2. Elke open safeguard heeft een eigenaar of een gemotiveerd geaccepteerd risico.
3. De beoordeling wordt minstens jaarlijks herhaald.

---
id: iso27001-verklaring-van-toepasselijkheid
title: Verklaring van toepasselijkheid (SoA) bij ISO 27001 opstellen
category: security
subcategory: beleid en governance
description: Wat een SoA is, hoe je per Annex A-maatregel kiest en motiveert en hoe auditors ermee werken.
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [ISO 27001]
tags: [soa, iso 27001, annex a, isms, risicobehandeling]
wp: [P2-K2-W2]
status: general
source: ISO | https://www.iso.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De verklaring van toepasselijkheid (Statement of Applicability) legt vast welke maatregelen het ISMS gebruikt en waarom. De norm eist haar bij de risicobehandeling (clausule 6.1.3).

## Wat staat erin?

- De maatregelen die nodig zijn om de risico's te behandelen.
- De reden voor opname.
- Of de maatregel is ingevoerd.
- Voor elke uitgesloten Annex A-maatregel: de reden van uitsluiting.

Annex A van ISO/IEC 27001:2022 telt 93 maatregelen in vier thema's: organisatorisch (37), mensen (8), fysiek (14) en technologisch (34).

## Werkwijze

1. Voer eerst de risicoanalyse uit en bepaal de behandeling per risico.
2. Kies de maatregelen die daarvoor nodig zijn, ook eigen maatregelen buiten Annex A.
3. Leg Annex A ernaast om te controleren dat je niets bent vergeten.
4. Motiveer opname: risico, wettelijke plicht, klanteis of bedrijfskeuze.
5. Motiveer uitsluiting met een feit, niet met "niet van toepassing".
6. Laat de directie of risico-eigenaren akkoord geven en geef de versie een datum.

## Sjabloon met voorbeelden

| Maatregel | Van toepassing | Reden | Status | Bewijs |
|---|---|---|---|---|
| A.5.23 Clouddiensten | Ja | Mail staat in de cloud | Deels | Leveranciersbeoordeling |
| A.7.7 Clear desk en clear screen | Ja | Bezoekers op kantoor | Ingevoerd | Beleid, GPO, rondgang |
| A.8.28 Veilig programmeren | Nee | Geen eigen ontwikkeling of scripts in productie | n.v.t. | Applicatieregister |
| A.8.13 Back-up | Ja | Risico op dataverlies | Ingevoerd | Hersteltestverslag |

## Hoe een auditor ermee werkt

De auditor gebruikt de SoA als routekaart: hij kiest maatregelen en vraagt bewijs dat ze werken. Hij controleert ook of uitsluitingen kloppen met de werkelijkheid en of de versie past bij de laatste risicoanalyse. "Ingevoerd" zonder bewijs leidt tot een bevinding.

## Controle achteraf

1. Alle 93 maatregelen hebben een keuze en een reden.
2. Elke maatregel uit het risicobehandelplan staat in de SoA.
3. Status en bewijs zijn recent gecontroleerd en hebben een eigenaar.
4. Versie, datum en goedkeurder zijn ingevuld.

---
id: interne-audit-informatiebeveiliging
title: Een interne audit op informatiebeveiliging voorbereiden en uitvoeren
category: security
subcategory: beleid en governance
description: Auditplan, steekproeven, bewijs verzamelen en bevindingen formuleren voor een interne ISMS-audit.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [ISO 27001, ISO 19011]
tags: [interne audit, isms, bevindingen, steekproef, bewijs]
wp: [P2-K2-W2]
status: general
source: ISO | https://www.iso.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Toetsen of het ISMS voldoet aan eigen afspraken en aan de norm (ISO 27001 clausule 9.2), en of het in de praktijk werkt. ISO 19011 geeft richtlijnen voor het auditen van managementsystemen.

## Auditplan

Leg vooraf vast:

- doel, scope en criteria (norm, beleid, procedures);
- auditor: niet iemand die zijn eigen werk beoordeelt;
- planning, gesprekspartners en op te vragen documenten;
- hoe en aan wie je rapporteert.

## Steekproeven

Trek zelf de steekproef uit een volledige lijst; laat de geauditeerde geen voorbeelden uitkiezen.

| Onderwerp | Populatie | Voorbeeldsteekproef | Bewijs |
|---|---|---|---|
| Uitdiensttreding | HR-lijst vertrekkers | 8 personen | Datum blokkade account |
| Wijzigingen | Changeregister | 10 changes | Goedkeuring en test |
| Back-up | Back-upjobs | 3 systemen | Hersteltestverslag |
| Beheerrechten | Leden beheergroepen | Alle leden | Aanvraag en akkoord |

De aantallen zijn voorbeelden; kies ze op basis van risico en omvang.

## Uitvoeren

1. Houd een korte startbijeenkomst.
2. Verzamel bewijs via interview, document en waarneming. Laat bij voorkeur zien in plaats van vertellen.
3. Noteer per punt: wat gezien, waar, wanneer en bij wie.
4. Bespreek mogelijke bevindingen direct, zodat misverstanden verdwijnen.

## Bevinding formuleren

```text
Criterium:  Account wordt op de laatste werkdag geblokkeerd (procedure uitdiensttreding).
Constatering: Bij 2 van 8 vertrekkers was het account na 14 dagen nog actief.
Oorzaak:    HR meldt externen niet aan de servicedesk.
Risico:     Ongeautoriseerde toegang tot mail en bestanden.
Classificatie: Afwijking (minor)
```

Onderscheid afwijkingen van verbeterpunten. Schrijf feiten, geen oordeel over personen.

## Opvolging

Elke afwijking krijgt een eigenaar, een corrigerende maatregel die de oorzaak aanpakt en een einddatum (clausule 10.2). De resultaten gaan naar de directiebeoordeling.

## Controle achteraf

1. Elke bevinding is herleidbaar tot criterium en bewijs.
2. Het rapport is besproken en ontvangen door de verantwoordelijke leiding.
3. Je hebt later gecontroleerd of de maatregel werkt, niet alleen of hij is uitgevoerd.

---
id: acceptable-use-policy-ict
title: Gebruikersreglement (acceptable use policy) voor ICT-middelen opstellen
category: security
subcategory: beleid en governance
description: Welke afspraken over apparaten, mail en internet in een gebruikersreglement horen en hoe je ze laat bevestigen.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Beleid, ISO 27001]
tags: [gebruikersreglement, acceptable use, ict-middelen, privacy, onboarding]
wp: [P2-K2-W2]
status: general
source: Autoriteit Persoonsgegevens | https://www.autoriteitpersoonsgegevens.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Medewerkers weten vooraf wat mag, wat niet mag en wat er gecontroleerd wordt. Dit sluit aan op ISO 27001-maatregel A.5.10 over aanvaardbaar gebruik.

## Opbouw

| Onderdeel | Voorbeeldafspraak |
|---|---|
| Reikwijdte | Medewerkers, stagiairs en ingehuurden, ook thuis |
| Apparaten | Vergrendelen, verlies direct melden, geen eigen software zonder akkoord |
| Accounts | Persoonlijk, nooit delen, MFA verplicht |
| E-mail | Niet automatisch doorsturen naar privéadressen, verdachte mail melden |
| Internet en AI-diensten | Geen vertrouwelijke gegevens in niet goedgekeurde diensten |
| Privégebruik | Beperkt toegestaan, geen illegale of aanstootgevende inhoud |
| Opslag | Werkbestanden op de afgesproken locaties |
| Monitoring | Wat wordt gelogd, waarom, wie kijkt en hoe lang bewaard |
| Uitdiensttreding | Middelen inleveren, toegang stopt, zakelijke data overdragen |
| Gevolgen | Wat er kan gebeuren bij overtreding |

## Schrijfregels

- Houd het kort en gebruik herkenbare voorbeelden.
- Beschrijf alleen regels die je kunt uitleggen en handhaven.
- Verwijs voor details naar procedures, zodat het reglement stabiel blijft.

## Invoeren

1. Stel het concept op met IT, HR en de privacyverantwoordelijke.
2. Is er een ondernemingsraad, vraag dan op tijd instemming: regelingen over verwerking van personeelsgegevens en over personeelsvolgsystemen vallen onder het instemmingsrecht (artikel 27 WOR).
3. Controle op gebruik moet noodzakelijk en evenredig zijn en vooraf bekend.
4. Licht het toe bij onboarding en laat de medewerker voor ontvangst tekenen, op papier of digitaal met datum en versienummer.
5. Vraag bij wezenlijke wijzigingen opnieuw om bevestiging.

## Bevestiging

```text
Ik heb het gebruikersreglement ICT, versie <nummer>, ontvangen en gelezen
en weet bij wie ik terecht kan met vragen.
Naam:            Functie:
Datum:           Handtekening:
```

## Controle achteraf

1. Alle huidige medewerkers en ingehuurden hebben de actuele versie bevestigd.
2. Monitoring in de systemen komt overeen met wat het reglement beschrijft.
3. Het reglement heeft een eigenaar en een jaarlijkse herzieningsdatum.

---
id: clean-desk-clear-screen-beleid
title: Clean desk en clear screen: beleid en controle
category: security
subcategory: fysieke en personele beveiliging
description: Regels voor een opgeruimd bureau en een vergrendeld scherm en hoe je naleving controleert zonder te bestraffen.
kind: procedure
platform: Windows en kantooromgeving
difficulty: beginner
tech: [Groepsbeleid, Windows]
tags: [clean desk, clear screen, schermvergrendeling, fysieke beveiliging, bewustwording]
wp: [P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat bezoekers, schoonmakers of collega's zonder bevoegdheid gegevens meelezen of meenemen. ISO 27001 noemt dit in maatregel A.7.7.

## Regels

| Situatie | Afspraak |
|---|---|
| Je loopt weg | Scherm vergrendelen met Windows-toets + L |
| Einde werkdag | Papier in een afgesloten kast, laptop mee of op slot |
| Printen | Direct ophalen of printen met pas |
| Vergaderruimte | Whiteboard wissen, papieren meenemen |
| Wachtwoorden | Niet op briefjes, gebruik een wachtwoordbeheerder |
| USB-sticks en documenten | Niet onbeheerd laten liggen |

## Techniek als vangnet

Stel in een GPO het beleid in onder Computer Configuration, Policies, Windows Settings, Security Settings, Local Policies, Security Options: **Interactive logon: Machine inactivity limit**. De waarde is in seconden, bijvoorbeeld 600. Na toepassen is een herstart nodig.

Controleer op een werkplek:

```powershell
Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System' |
  Select-Object InactivityTimeoutSecs
```

Een lege uitkomst betekent dat de limiet niet via dit beleid is ingesteld.

## Controleren zonder bestraffen

1. Kondig aan dat er rondgangen zijn en wat je bekijkt.
2. Loop op wisselende momenten, bijvoorbeeld na werktijd.
3. Open geen lades en lees geen documenten.
4. Laat een vriendelijk kaartje achter met wat goed ging en wat beter kan.
5. Leg vertrouwelijk papier veilig weg en meld de eigenaar waar het ligt.
6. Rapporteer aantallen per afdeling, geen namen.
7. Neem belemmeringen weg: te weinig kasten of een verre printer.

Stuur nooit berichten vanaf iemands onvergrendelde computer als grap: je handelt dan onder diens account.

## Controle achteraf

1. De vergrendellimiet staat op de testwerkplek en vergrendelt daadwerkelijk.
2. Medewerkers hebben een afsluitbare opbergplek.
3. Resultaten van rondgangen worden als trend gevolgd.
4. Herhaalde knelpunten hebben een actie en eigenaar.

---
id: personeelsscreening-vog-geheimhouding
title: Personeelsscreening, VOG en geheimhoudingsverklaring voor ICT-functies
category: security
subcategory: fysieke en personele beveiliging
description: Welke screening bij beheerfuncties gebruikelijk is en wat een VOG en geheimhoudingsverklaring wel en niet afdekken.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [HR-proces, ISO 27001]
tags: [screening, vog, geheimhouding, nda, indiensttreding]
wp: [P2-K2-W2]
status: general
source: Dienst Justis | https://www.justis.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheerders kunnen vaak bij alle mail, bestanden en logs. Screening vooraf en duidelijke afspraken beperken dat risico (ISO 27001 A.6.1 en A.6.6), naast technische maatregelen.

## Gebruikelijke stappen

| Stap | Toelichting |
|---|---|
| Identiteit controleren | Origineel identiteitsbewijs |
| Diploma's en certificaten | Bij de uitgever natrekken |
| Referenties | Met toestemming van de kandidaat |
| VOG | Bij indiensttreding en eventueel periodiek |
| Geheimhouding | Tekenen vóór toegang tot systemen |

Stem de zwaarte af op de functie: een domeinbeheerder vraagt meer dan een medewerker zonder bijzondere rechten. Leg vooraf aan kandidaten uit wat je controleert.

## VOG

Een Verklaring Omtrent het Gedrag wordt afgegeven door Dienst Justis. Justis beoordeelt of justitiële gegevens een bezwaar vormen voor het doel van de aanvraag. Kies bij de aanvraag de passende functieaspecten, zoals omgang met gevoelige informatie en systemen.

**Dekt wel:** een toets op relevante justitiële gegevens binnen de terugkijktermijn.

**Dekt niet:** vakkennis, integriteit in het algemeen, feiten die niet geregistreerd zijn en wat na de afgiftedatum gebeurt.

## Geheimhoudingsverklaring

Neem op:

- welke informatie vertrouwelijk is, inclusief wat je als beheerder toevallig ziet;
- dat inzage alleen mag als de taak dat vraagt;
- dat de plicht na het dienstverband doorloopt;
- hoe en waar je een datalek of misstand meldt.

Een verklaring voorkomt geen misbruik; ze maakt de verwachting duidelijk en biedt een grondslag om op te treden. Ze mag wettelijk beschermd melden van misstanden (klokkenluiden) niet blokkeren. Laat boetebedingen juridisch toetsen.

## Privacy

Bewaar niet meer dan nodig, beperk wie het personeelsdossier ziet en zoek niet ongericht naar privégegevens van kandidaten.

## Controle achteraf

1. Voor elke beheerder is vastgelegd dat screening en geheimhouding rond zijn voordat rechten zijn toegekend.
2. Ingehuurde en externe beheerders vallen onder dezelfde eisen.
3. Bij functiewijziging wordt opnieuw beoordeeld of screening en rechten passen.

---
id: bezoekersregistratie-tailgating
title: Bezoekersregistratie en tailgating voorkomen op kantoor
category: security
subcategory: fysieke en personele beveiliging
description: Hoe je bezoekers registreert en begeleidt en meeliften door toegangsdeuren tegengaat.
kind: procedure
platform: Kantooromgeving
difficulty: beginner
tech: [Toegangscontrole, Fysieke beveiliging]
tags: [bezoekers, tailgating, toegangspas, social engineering, receptie]
wp: [P2-K2-W2]
status: general
source: Nationaal Cyber Security Centrum | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Weten wie er in het pand is en voorkomen dat onbevoegden bij werkplekken, netwerkpunten of de serverruimte komen (ISO 27001 A.7.2). Tailgating is meelopen door een deur die een ander opent.

## Bezoekersproces

1. De gastheer meldt het bezoek vooraf aan.
2. De receptie controleert de afspraak en zo nodig de identiteit.
3. Registreer naam, organisatie, gastheer, aankomst- en vertrektijd.
4. Geef een duidelijk herkenbare bezoekerspas met datum.
5. De gastheer haalt de bezoeker op, begeleidt hem en brengt hem terug.
6. Neem de pas in en noteer de vertrektijd.

Registreer niet meer dan nodig, maak geen kopie van een identiteitsbewijs zonder wettelijke grondslag, leg niet een open lijst neer waarop bezoekers elkaars namen lezen en spreek een bewaartermijn af.

## Monteurs en leveranciers

- Controleer onaangekondigde monteurs door de leverancier te bellen op een nummer uit je eigen administratie.
- Begeleid ze in de serverruimte en patchkasten en noteer wat is gedaan.

## Tailgating tegengaan

| Maatregel | Werking |
|---|---|
| Iedereen biedt eigen pas aan | Toegang wordt per persoon vastgelegd |
| Zichtbaar dragen van pas | Onbekenden vallen op |
| Deurdranger en open-deuralarm | Deur blijft niet openstaan |
| Sluis of tourniquet | Eén persoon per autorisatie, voor gevoelige ruimten |
| Aanspreekzin | "Kan ik u naar de receptie brengen?" |

Spreek af dat niemand wordt verweten dat hij een collega om zijn pas vraagt. Laat de directie dat zichtbaar voordoen. Vluchtdeuren mogen bij nood nooit geblokkeerd zijn.

## Verlies en vertrek

Blokkeer een verloren pas direct en trek passen van vertrekkers op de laatste dag in. Meld iemand die weigert zich te legitimeren bij de receptie of beveiliging; houd niemand zelf tegen.

## Controle achteraf

1. Het register van vandaag klopt met het aantal uitgegeven passen.
2. Toegangsrechten worden periodiek vergeleken met de HR-lijst.
3. Een aangekondigde oefening laat zien of onbekenden worden aangesproken.

---
id: cyberverzekering-eisen-dekking
title: Cyberverzekering: wat dekt het en welke eisen stellen verzekeraars
category: security
subcategory: beleid en governance
description: Gangbare dekking, uitsluitingen en de technische minimummaatregelen die verzekeraars vaak vragen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Risicobeheer]
tags: [cyberverzekering, risico-overdracht, polisvoorwaarden, uitsluitingen, minimummaatregelen]
wp: [P2-K2-W2]
status: general
source: Nationaal Cyber Security Centrum | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen wat een cyberverzekering overneemt en welke technische feiten IT moet aanleveren. Verzekeren is risico overdragen: het vervangt geen beveiliging. De polisvoorwaarden zijn altijd leidend en verschillen per verzekeraar.

## Gangbare dekking

| Soort | Voorbeelden |
|---|---|
| Hulp bij incidenten | Responsteam, forensisch onderzoek, juridisch advies |
| Eigen schade | Herstel van data en systemen, bedrijfsonderbreking |
| Aansprakelijkheid | Claims van klanten of betrokkenen, verweerkosten |
| Communicatie | Informeren van betrokkenen, PR-ondersteuning |
| Afpersing | Soms onderhandeling of vergoeding, onder strikte voorwaarden |

## Veelvoorkomende uitsluitingen en beperkingen

- oorlog en door staten gesteunde aanvallen;
- bekende kwetsbaarheden of incidenten van vóór de ingangsdatum;
- boetes, voor zover niet verzekerbaar of uitgesloten;
- niet nakomen van beloofde maatregelen;
- uitval bij leveranciers of cloud, vaak beperkt gedekt;
- eigen risico, wachttijd bij bedrijfsonderbreking en sublimieten per schadesoort.

## Vaak gevraagde maatregelen

| Maatregel | Bewijs dat je kunt tonen |
|---|---|
| MFA op mail, externe toegang en beheer | Export van beleid en uitzonderingen |
| Gescheiden of onveranderbare back-ups | Configuratie en hersteltestverslag |
| EDR of antivirus op alle systemen | Dekkingsrapport |
| Patchbeheer, geen niet ondersteunde systemen | Patchrapport en uitzonderingenlijst |
| Incidentresponsplan | Document en oefenverslag |
| Training van medewerkers | Deelnamelijst |

## Vragenlijst invullen

Antwoord feitelijk. "MFA overal" terwijl één beheeraccount uitgezonderd is, kan de uitkering in gevaar brengen: bij het aangaan geldt een mededelingsplicht (artikel 7:928 BW). Noteer uitzonderingen en laat antwoorden controleren door wie de systemen beheert.

## Bij een incident

Zet het meldnummer van de verzekeraar in het incidentplan, ook offline. Polissen eisen vaak snelle melding en soms toestemming voordat je externe partijen inschakelt. Meldplichten, zoals bij datalekken, blijven je eigen verantwoordelijkheid.

## Controle achteraf

1. Elk antwoord op de vragenlijst is met bewijs onderbouwd.
2. Uitsluitingen zijn besproken met de directie.
3. Wijzigingen in de omgeving worden zo nodig aan de verzekeraar gemeld.
