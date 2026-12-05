---
id: servicedesk-ticket-audit-kwaliteitsbeoordeling-checklist
title: Ticket-audit en kwaliteitsbeoordeling op de servicedesk
category: servicedesk
subcategory: Kwaliteitsbeheer
description: Procedure en beoordelingschecklist om steekproefsgewijs de registratie-, communicatie- en oploskwaliteit van servicedesktickets te auditen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ITSM, TOPdesk, ITIL 4, PowerShell]
tags: [ticket audit, kwaliteitsbeoordeling, quality assurance, qa, servicedesk, steekproef, checklist, ticketkwaliteit, topdesk, kpi, review, coaching]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W2]
related: [servicedesk-veelgemaakte-fouten-ticketregistratie-voorkomen, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren, sla-kpi-afspraken]
status: practice
errorcodes: []
source: ITIL 4 Service Desk Practice | https://www.axelos.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure om wekelijks of maandelijks een gestructureerde steekproef van afgesloten en geescaleerde tickets te beoordelen. Een ticket-audit maakt aantoonbaar of de servicedesk volledig registreert, helder communiceert en conform SLA en werkafspraken werkt.

## Auditcriteria en wegingsfactoren

Beoordeel elk geselecteerd ticket op vaste, objectieve criteria met een maximale score van 100 punten. Een score vanaf 80 punten geldt doorgaans als voldoende; lager dan 70 punten vereist directe nabespreking.

| Criterium | Gewicht | Waar controleer je op |
| --- | --- | --- |
| Registratie en context | 20% | Juiste aanmelder, gekoppeld object (CI), foutmelding en tijdstip vastgelegd |
| Classificatie en prioriteit | 15% | Correcte categorie, subcategorie en impact-urgentiematrix toegepast |
| Diagnose en onderbouwing | 20% | Uitgevoerde controles en meetresultaten staan reproduceerbaar in de voortgang |
| Klantcommunicatie | 20% | Correcte toon, begrijpelijke taal zonder onnodig jargon en tijdige updates |
| Oplossing en afsluiting | 15% | Werkelijke oorzaak en oplossing gedocumenteerd; gebruiker heeft bevestigd |
| SLA en overdracht | 10% | Status correct gebruikt (zoals wachten op gebruiker) en nette escalatie |

## Steekproef selecteren en beoordelen

Selecteer per medewerker elke periode minimaal vijf willekeurige afgesloten tickets uit de ITSM-export om selectiebias te voorkomen. Gebruik onderstaand PowerShell-script om een aselecte steekproef uit een CSV-export te trekken.

```powershell safe
$exportPad = "C:\Beheer\Exports\tickets-november.csv"
$tickets = Import-Csv -Path $exportPad -Delimiter ";"

$steekproef = $tickets |
    Where-Object { $_.Status -eq "Afgesloten" } |
    Group-Object -Property Behandelaar |
    ForEach-Object {
        $_.Group | Get-Random -Count ([Math]::Min(5, $_.Count))
    }

$steekproef |
    Select-Object Ticketnummer, Behandelaar, Categorie, Prioriteit, OplostijdMin |
    Export-Csv -Path "C:\Beheer\Exports\audit-steekproef.csv" -Delimiter ";" -NoTypeInformation
```

> [!VERIFIEER] Kolomnamen zoals `Behandelaar`, `Status` en `OplostijdMin` en het scheidingsteken (`;` of `,`) verschillen per ITSM-pakket (bijvoorbeeld TOPdesk, ServiceNow of Jira Service Management) en taalinstelling.

Leg de beoordeling per ticket vast met een vast auditformulier zodat resultaten tussen beoordelaars vergelijkbaar blijven.

```text safe
TICKET-AUDITFORMULIER
Ticketnummer       : [INC-nummer]
Behandelaar        : [Naam]
Beoordelaar / Datum: [Naam] / [YYYY-MM-DD]

1. Registratie & CI gekoppeld       (0-20): [score] | Opmerking: [...]
2. Classificatie & Prioriteit       (0-15): [score] | Opmerking: [...]
3. Diagnose & Logische stappen      (0-20): [score] | Opmerking: [...]
4. Klantcommunicatie & Toon         (0-20): [score] | Opmerking: [...]
5. Oplossing & KB-verwijzing        (0-15): [score] | Opmerking: [...]
6. SLA-discipline & Statusgebruik   (0-10): [score] | Opmerking: [...]

Totaalscore: [0-100] | Advies: [Voldoende / Bespreken in 1-op-1 / KB bijwerken]
```

## Voorbeeld

Onderstaande uitvoer toont een afgeronde beoordeling voor een eerstelijnsincident op werkstation `WS-FIN-04.contoso.local` met IP-adres `10.20.10.5`.

```text output
TICKET-AUDIT RESULTAAT - WEEK 48
Ticketnummer : INC-2026-0412
Behandelaar  : S. de Vries (Eerstelijns)
Object (CI)  : WS-FIN-04.contoso.local (10.20.10.5)
Onderwerp    : Netwerkschijf K: op SRV-01 niet bereikbaar na wachtwoordwijziging

Scores:
- Registratie & CI       : 18/20 (foutcode ontbrak, werkstation wel gekoppeld)
- Classificatie          : 15/15 (Netwerk > Netwerkschijf, P3 correct)
- Diagnose               : 16/20 (ping en net use getest, DNS-check niet genoteerd)
- Klantcommunicatie      : 20/20 (duidelijke uitleg zonder jargon)
- Oplossing & afsluiting : 12/15 (oorzaak genoemd, geen KB-artikel gekoppeld)
- SLA & statusgebruik    : 10/10 (binnen 45 min opgelost, SLA gehaald)

Totaalscore : 91/100 (Voldoende)
Verbeterpunt: Koppel bij herhalende netwerkschijfmeldingen direct KB-0142.
```

## Veelvoorkomende fouten

- Alleen klachten of geescaleerde tickets auditen, waardoor het kwaliteitsbeeld scheef wordt en goede voorbeelden ontbreken.
- De audit als afrekenmiddel gebruiken in plaats van als coachingsinstrument voor het hele team.
- Subjectief beoordelen zonder wegingstabel, zodat twee teamleiders hetzelfde ticket totaal anders scoren.
- Verbeterpunten wel noteren, maar niet terugkoppelen aan de behandelaar of vertalen naar bijgewerkte kennisartikelen.

## Controle achteraf

Controleer na elke auditronde of alle gescoorde tickets zijn besproken in het individuele coachingsgesprek en of de gemiddelde teamscore over de laatste drie maanden aantoonbaar stijgt of stabiel boven de norm (minimaal 80%) blijft.

---
id: servicedesk-veelgemaakte-fouten-ticketregistratie-voorkomen
title: Veelgemaakte fouten bij ticketregistratie voorkomen
category: servicedesk
subcategory: Ticketregistratie
description: Praktisch naslagwerk met de meest voorkomende fouten bij incidentregistratie op de servicedesk en concrete standaarden om herwerk te voorkomen.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [ITSM, TOPdesk, ITIL 4, Active Directory]
tags: [ticketregistratie, incidentregistratie, veelgemaakte fouten, classificatie, prioriteit, impact, urgentie, escalatie, topdesk, servicedesk, first time fix, documentatie]
wp: [B1-K2-W1, B1-K2-W2]
related: [servicedesk-ticket-audit-kwaliteitsbeoordeling-checklist, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren, topdesk-sla-statussen-doorlooptijd-bewaken]
status: practice
errorcodes: []
source: TOPdesk Best Practices Servicedesk | https://www.topdesk.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit naslagwerk tijdens het aannemen, bijwerken en doorzetten van meldingen om onvolledige tickets, verkeerde prioriteiten en onnodig heen-en-weer vragen tussen eerste- en tweedelijn te voorkomen.

## Overzicht van veelgemaakte registratiefouten

Een onvolledig geregistreerd ticket kost de tweedelijn extra onderzoektijd en verlaagt de klanttevredenheid. Onderstaande tabel zet veelvoorkomende fouten direct naast de gewenste registratiewijze.

| Fouttype | Foutief voorbeeld | Correcte registratie | Gevolg van de fout |
| --- | --- | --- | --- |
| Vage korte omschrijving | `Printer werkt niet` | `HP-FIN-02 op 2e verdieping geeft papierstoring bij lade 2` | Onmogelijk om snel te prioriteren of patronen te herkennen |
| Ontbrekend object (CI) | Geen apparaat gekoppeld | Werkstation `WS-HR-11` en server `SRV-01` gekoppeld | Geen storingshistorie per apparaat op te bouwen |
| Eigen inschatting van prioriteit | `P1 want gebruiker heeft haast` | Prioriteit bepaald op basis van impact x urgentie (bijv. P3) | SLA-vervuiling en echte bedrijfsbrede storingen raken ondergesneeuwd |
| Geen diagnose voor escalatie | `Doorgezet naar systeembeheer` | Ping, DNS, foutmelding en tijdstip van optreden genoteerd | Tweedelijn moet gebruiker opnieuw bellen voor basisvragen |
| Onvolledige oplossingsnotitie | `Opgelost` | `Print Spooler herstart op SRV-01 en vastgelopen taak verwijderd` | Kennis gaat verloren en auditscore daalt |

## Sjabloon voor volledige ticketregistratie

Hanteer bij elke melding een vaste structuur zodat elke collega het ticket direct kan overnemen zonder aanvullende vragen te stellen aan de eindgebruiker.

```text safe
KORTE OMSCHRIJVING
[Applicatie of CI] - [Concreet symptoom] - [Locatie of scope]

VERZOEK / PROBLEEMOMSCHRIJVING
- Wie / Scope      : [Enkele gebruiker / Afdeling / Organisatiebreed]
- Apparaat / CI    : [Hostnaam, asset-ID of IP-adres]
- Sinds wanneer    : [Datum en tijdstip, evt. na wijziging of update]
- Exacte melding   : [Letterlijke fouttekst of foutcode]
- Reproductie      : [Altijd / Incidenteel + stappen]

REEDS UITGEVOERDE DIAGNOSE (1E LIJN)
1. [Uitgevoerde controle + resultaat]
2. [Uitgevoerde controle + resultaat]

AFSPRAAK MET GEBRUIKER
- Bereikbaarheid   : [Telefoonnummer / Teams / Werkdagen]
- Verwachting      : [Terugbelafspraak of richttijd conform SLA]
```

> [!VERIFIEER] Welke velden verplicht zijn bij opslaan of escaleren (zoals CI-koppeling, categorie of oplossingsveld) stel je per organisatie in via formulierontwerp in het gebruikte ITSM-systeem.

## Voorbeeld

Vergelijking tussen een afgekeurd eerstelijnsticket en de gecorrigeerde versie voor een verbindingsprobleem richting bestandsserver `SRV-01.contoso.local` (`10.20.10.5`).

```text output
[FOUTIEF TICKET - INC-2026-0501]
Korte omschrijving : Kan niet bij bestanden
Omschrijving       : Gebruiker kan map niet openen. Graag oppakken.
CI                 : (leeg)
Prioriteit         : P1 (Handmatig aangepast)

[CORRECT TICKET - INC-2026-0501]
Korte omschrijving : Netwerkschijf S: op SRV-01 geeft toegang geweigerd (Financien)
Omschrijving       :
- Wie / Scope      : 1 gebruiker (j.bakker@contoso.local), collega's hebben wel toegang
- Apparaat / CI    : WS-FIN-08.contoso.local (10.20.10.42) -> SRV-01.contoso.local (10.20.10.5)
- Sinds wanneer    : 02-12-2026 08:45, direct na functiewijziging naar team Crediteuren
- Exacte melding   : "Windows kan geen toegang krijgen tot \\SRV-01\Financien (0x80070005)"
- Diagnose 1e lijn : Ping naar 10.20.10.5 werkt (1 ms); AD-groep GG_Fin_Read ontbreekt
Prioriteit         : P3 (Impact: Laag, Urgentie: Normaal)
Doorgezet naar     : 2e lijn Systeembeheer voor groepslidmaatschap na akkoord manager
```

## Veelvoorkomende fouten

- Meerdere losse problemen van een gebruiker in een enkel ticket proppen, waardoor doorlooptijd en categorie niet meer kloppen.
- Interne technische aantekeningen of kritische opmerkingen over een gebruiker per ongeluk in het voor de melder zichtbare voortgangsveld typen.
- Een standaardaanvraag (zoals een nieuw account of monitor) registreren als incident in plaats van serviceverzoek, wat storingsrapportages vertekent.
- Vergeten de status terug te zetten naar `In behandeling` zodra de gebruiker heeft gereageerd op een eerdere vraag.

## Controle achteraf

Loop voor het opslaan of escaleren drie vragen langs: kan een collega zonder de gebruiker te bellen verder met dit ticket, is het juiste CI gekoppeld en sluit de prioriteit aan op de vastgestelde impact-urgentiematrix?

---
id: servicedesk-selfservice-adoptie-stimuleren-gebruikers
title: Selfservice-adoptie onder eindgebruikers stimuleren
category: servicedesk
subcategory: Selfservice en gebruikersadoptie
description: Praktische aanpak om eindgebruikers actief naar het selfserviceportaal en de kennisbank te begeleiden en telefoondruk op de servicedesk te verlagen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ITSM, Selfserviceportaal, TOPdesk, Knowledge Base]
tags: [selfservice, selfserviceportaal, adoptie, shift-left, kennisbank, eindgebruikers, servicedesk, portaal, deflectie, gebruikerscommunicatie, topdesk, melding indienen]
wp: [B1-K2-W2, P2-K2-W1, P2-K2-W2]
related: [kennisartikel-schrijven-kb, servicedesk-maandrapportage-storingen-trends-opstellen, topdesk-meldingen-registreren-eerste-tweedelijn, sla-kpi-afspraken]
status: practice
errorcodes: []
source: ITIL 4 Continual Improvement & Service Desk | https://www.axelos.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze aanpak wanneer eindgebruikers voornamelijk bellen of mailen voor standaardvragen en het selfserviceportaal onderbenut blijft. Hogere selfservice-adoptie verlaagt wachttijden, verbetert de registratiekwaliteit en geeft behandelaars meer tijd voor complexe storingen.

## Kanalen en maatregelen voor hogere adoptie

Adoptie ontstaat niet door het eenmalig sturen van een aankondigingsmail, maar door drempels weg te nemen en het portaal consequent als snelste route in te richten.

| Maatregel | Doelgroep | Concrete actie servicedesk | Meetbare KPI |
| --- | --- | --- | --- |
| Eenvoudige catalogus | Alle medewerkers | Top-10 aanvragen direct als tegel op de startpagina zetten | Percentage portalmeldingen |
| Shift-left kennisbank | Zelfredzame gebruikers | Zoekbare handleidingen met schermafbeeldingen in gewone taal | Deflectiepercentage (opgelost zonder ticket) |
| Zachte kanaalsturing | Bellers en mailers | Standaardvragen eenmalig helpen en direct portal-link meesturen | Daling aandeel e-mail- en telefoontickets |
| Snelle verwerking | Aanvragers | Standaardaanvragen via portaal sneller afhandelen door complete data | Doorlooptijd portaal versus e-mail |
| Periodieke feedback | Key-users | Kwartaalcheck op zoektermen zonder resultaat in het portaal | Percentage succesvolle zoekopdrachten |

## Portaalstructuur en communicatiesjabloon

Houd de hoofdcategorieen in het selfserviceportaal klein en herkenbaar vanuit het perspectief van de gebruiker, niet vanuit interne IT-afdelingsnamen.

```yaml safe
selfservice_portaal:
  url: "https://servicedesk.contoso.local"
  authenticatie: "Single Sign-On (Entra ID / ADFS)"
  hoofdtegels:
    - naam: "Wachtwoord en inloggen"
      acties: ["MFA resetten", "Account ontgrendelen", "VPN handleiding"]
    - naam: "Werkplek en hardware"
      acties: ["Nieuwe muis of headset", "Defecte laptop melden", "Printer toevoegen"]
    - naam: "Applicaties en rechten"
      acties: ["Toegang netwerkmap aanvragen", "Software installeren", "Mailbox delen"]
    - naam: "Storing melden"
      acties: ["Incident registreren met verplichte velden"]
```

> [!VERIFIEER] Beschikbare formulieren, automatische zoek-suggesties (ticket-deflectie) en SSO-koppelingen hangen af van de licentie en versie van het gebruikte ITSM-platform.

Gebruik een positieve, behulpzame afsluittekst bij e-mailtickets om gebruikers zonder frustratie naar het portaal te wijzen.

```text safe
Onderwerp: Opgelost - Toegang tot netwerkmap Financien [INC-2026-0618]

Beste collega,

Uw aanvraag is uitgevoerd; na opnieuw aanmelden is de map bereikbaar.

Tip voor een volgende keer: via het selfserviceportaal (https://servicedesk.contoso.local)
kunt u onder "Applicaties en rechten" direct toegang aanvragen. Doordat alle benodigde
gegevens meteen worden uitgevraagd, kunnen wij uw aanvraag meestal sneller verwerken en
volgt u zelf live de status.

Met vriendelijke groet,
IT Servicedesk Contoso
```

## Voorbeeld

Overzicht van een kwartaalmeting op `servicedesk.contoso.local` na het vereenvoudigen van formulieren en het toevoegen van vijftien veelgevraagde kennisartikelen.

```text output
SELFSERVICE ADOPTIE-OVERZICHT - CONTOSO.LOCAL (Q3 vs Q4)
Totaal ontvangen tickets : 1.420 (Q3) -> 1.290 (Q4)
- Via telefoon           : 58% -> 41% (-17%)
- Via e-mail             : 27% -> 14% (-13%)
- Via selfserviceportaal : 15% -> 45% (+30%)

Kennisbank & Deflectie:
- Meest bekeken artikel  : "MFA opnieuw instellen op nieuwe telefoon" (312 views)
- Zoekopdrachten zonder hit: gedaald van 24% naar 7%
- Gem. oplostijd portaal : 2,1 uur (tegenover 5,4 uur bij onvolledige e-mails)
```

## Veelvoorkomende fouten

- Het portaal inrichten met IT-jargon zoals `IAM`, `CMDB` of `SCCM` in plaats van begrijpelijke gebruikerstermen.
- Lange formulieren met vijftien verplichte velden aanbieden, waardoor gebruikers afhaken en alsnog de telefoon pakken.
- De telefoonlijn abrupt afsluiten voor storingen met hoge urgentie; telefonisch melden moet voor spoed altijd mogelijk blijven.
- Geen onderhoud plegen op kennisartikelen, waardoor gebruikers verouderde instructies vinden en het vertrouwen in het portaal verliezen.

## Controle achteraf

Controleer maandelijks de kanaalverdeling (telefoon, e-mail, portaal) en de top-10 zoektermen zonder zoekresultaat in het selfserviceportaal. Maak voor de drie meest gezochte ontbrekende onderwerpen direct een nieuw kennisartikel of formulier aan.

---
id: servicedesk-maandrapportage-storingen-trends-opstellen
title: Maandrapportage van storingen en trends opstellen
category: servicedesk
subcategory: Rapportage en analyse
description: Sjabloon en analysewerkwijze om uit ITSM-exportdata een heldere maandrapportage met SLA-prestaties, terugkerende storingen en verbetervoorstellen op te stellen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ITSM, PowerShell, Excel, ITIL 4]
tags: [maandrapportage, trendanalyse, storingen, kpi, sla, probleembeheer, rapportage, servicedesk, incidentanalyse, dashboard, managementrapportage, topdesk]
wp: [B1-K3-W2, P2-K2-W1, P2-K2-W2]
related: [sla-kpi-afspraken, itil-incident-probleem-wijziging, topdesk-sla-statussen-doorlooptijd-bewaken, servicedesk-selfservice-adoptie-stimuleren-gebruikers]
status: practice
errorcodes: []
source: ITIL 4 Measurement and Reporting Practice | https://www.axelos.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit sjabloon aan het begin van elke maand om het IT-management en beheerteams inzicht te geven in het ticketvolume, de SLA-prestaties en structurele storingsbronnen. De rapportage vormt directe input voor probleembeheer en capaciteitsplanning.

## Vaste onderdelen van de maandrapportage

Een goede maandrapportage bevat niet alleen aantallen, maar verbindt cijfers direct aan oorzaken en concrete verbeteracties.

| Sectie | Kengetallen / KPI | Databron | Stuurinformatie |
| --- | --- | --- | --- |
| Volumeoverzicht | Aangemaakt, afgesloten en openstaande backlog | ITSM-export | Werkdruk en achterstand signaleren |
| SLA-prestaties | Percentage binnen oplostijd per prioriteit (P1-P4) | SLA-rapportage | Aantonen of afspraken met de business worden gehaald |
| First Time Fix (FTF) | Percentage direct opgelost door de 1e lijn | Escalatiestatistiek | Kennislacunes en overdrachtsknelpunten opsporen |
| Top-5 categorieen en CI's | Meest gemelde applicaties, servers en werkplekken | Categorie- en CI-velden | Kandidaten voor probleembeheer (PRB) aanwijzen |
| Verbeteracties | Concrete acties met eigenaar en deadline | Overleg 1e/2e lijn | Structurele daling van herhalende incidenten borgen |

## Trendanalyse uitvoeren op CSV-export

Export data uit het ITSM-systeem over de afgesloten kalendermaand en aggregeer kerncijfers met onderstaand PowerShell-script voordat je de samenvatting schrijft.

```powershell safe
$maandData = Import-Csv -Path "C:\Beheer\Exports\incidenten-2026-11.csv" -Delimiter ";"
$totaal = $maandData.Count
$slaGehaald = ($maandData | Where-Object { $_.SLAGehaald -eq "Ja" }).Count
$ftfAantal = ($maandData | Where-Object { $_.EerstelijnsOpgelost -eq "Ja" }).Count

[PSCustomObject]@{
    TotaalIncidenten = $totaal
    SLAPercentage    = [Math]::Round(($slaGehaald / $totaal) * 100, 1)
    FTFPercentage    = [Math]::Round(($ftfAantal / $totaal) * 100, 1)
}

Write-Output "--- Top 5 Categorieen ---"
$maandData | Group-Object Categorie | Sort-Object Count -Descending | Select-Object -First 5 Name, Count

Write-Output "--- Top 5 Objecten (CI) ---"
$maandData | Where-Object { $_.ObjectCI } | Group-Object ObjectCI | Sort-Object Count -Descending | Select-Object -First 5 Name, Count
```

> [!VERIFIEER] Controleer vooraf of geannuleerde meldingen, dubbel aangemaakte tickets en testmeldingen zijn uitgefilterd in de exportquery van het ITSM-systeem; deze verschillen per omgeving.

## Voorbeeld

Beknopte weergave van een maandrapportage voor `contoso.local` over november 2026, inclusief signalering van een terugkerend probleem op bestands- en printserver `SRV-01` (`10.20.10.5`).

```text output
MAANDRAPPORTAGE SERVICEDESK - CONTOSO.LOCAL (NOVEMBER 2026)

1. Kerncijfers (t.o.v. oktober)
- Aangemaakte incidenten : 418 (+9%)
- Afgesloten incidenten  : 405
- Openstaande backlog    : 34 (+13, voornamelijk wachttijd hardwareleverancier)
- SLA behaald (totaal)   : 93,4% (norm: >= 92,0%)
- First Time Fix (1e lijn): 74,2% (norm: >= 75,0%)

2. Top-3 terugkerende storingen
- Print Spooler vastgelopen op SRV-01 (10.20.10.5) : 29 incidenten (+180%)
- Outlook profiel vraagt herhaaldelijk om MFA      : 21 incidenten
- VPN timeout voor thuiswerkers na slaapstand      : 16 incidenten

3. Aanbevolen acties (december)
- PRB-2026-019 geopend voor verouderde printerdriver op SRV-01 (eigenaar: 2e lijn)
- Kennisartikel KB-0205 publiceren voor MFA-tokenvernieuwing in Outlook
```

## Veelvoorkomende fouten

- Alleen tabellen en grafieken sturen zonder toelichting op de oorzaak achter een piek of daling.
- Incidenten (storingen) en standaardaanvragen (wijzigingen/verzoeken) op een hoop gooien, waardoor het storingsbeeld onbruikbaar wordt.
- Verkeerd geclassificeerde tickets (`Overig` als grootste categorie) niet opschonen voordat je trends presenteert.
- Geen vergelijking opnemen met de vorige maand of het driemaandsgemiddelde, waardoor niet zichtbaar is of een trend verbetert.

## Controle achteraf

Verifieer of de som van de deelcategorieen gelijk is aan het totaal aantal geanalyseerde tickets, controleer of voor elke top-3 storingspiek een eigenaar of probleemticket (`PRB`) is benoemd en archiveer de rapportage op de afgesproken beheerlocatie.

---
id: servicedesk-inwerkplan-nieuwe-medewerker-checklist
title: Inwerkplan en checklist voor nieuwe servicedeskmedewerkers
category: servicedesk
subcategory: Onboarding en opleiding
description: Gestructureerd inwerkplan van vier weken met concrete controlepunten om een nieuwe eerstelijns servicedeskmedewerker veilig en zelfstandig in te werken.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [ITSM, Active Directory, Microsoft 365, Knowledge Base]
tags: [inwerkplan, onboarding, nieuwe medewerker, checklist, servicedesk, buddy, meelopen, toegangsrechten, werkinstructies, eerstelijns, training, inwerken]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W2]
related: [servicedesk-veelgemaakte-fouten-ticketregistratie-voorkomen, servicedesk-ticket-audit-kwaliteitsbeoordeling-checklist, kennisartikel-schrijven-kb, topdesk-meldingen-registreren-eerste-tweedelijn]
status: practice
errorcodes: []
source: HDI Support Center Analyst Onboarding | https://www.thinkhdi.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit inwerkplan wanneer een nieuwe medewerker of stagiair start op de servicedesk. Een vaste fasering met duidelijke go-momenten voorkomt fouten met toegangsrechten, onvolledige ticketregistraties en onnodige werkdruk bij zowel de nieuwkomer als het team.

## Fasering inwerktraject van vier weken

Werk van observeren naar begeleid uitvoeren en uiteindelijk zelfstandig werken met een vaste buddy als aanspreekpunt.

| Fase | Periode | Focus van de week | Go-moment naar volgende fase |
| --- | --- | --- | --- |
| Fase 1: Basis en toegang | Week 1 | Werkplek, accounts, huisregels, ITSM-interface en meeluisteren | Alle basisrechten actief en 5 testtickets foutloos geregistreerd |
| Fase 2: Begeleid meedraaien | Week 2 | Zelf telefoontjes en standaardtickets oppakken onder toezicht buddy | 10 echte tickets gecontroleerd door buddy met minimale correcties |
| Fase 3: Zelfstandig met vangnet | Week 3 | Zelfstandig eerstelijns wachtrij behandelen, escalaties vooraf afstemmen | Eerste ticket-audit behaald met score van minimaal 80% |
| Fase 4: Volledig inzetbaar | Week 4 | Eigen diensten draaien, kennisartikel schrijven en evaluatie met teamleider | Positief inwerkgesprek en vastgesteld opleidingsplan |

## Onboarding-checklist voor de praktijkbegeleider

Doorloop onderstaande checklist samen met de nieuwe medewerker en vink elk onderdeel pas af nadat het aantoonbaar in de praktijk is getest.

```text safe
INWERKCHECKLIST SERVICEDESKMEDEWERKER

[ ] 1. Werkplek en toegangsrechten (voor dag 1 gereed)
    [ ] Gebruikersaccount, MFA en zakelijk e-mailadres getest
    [ ] Beheeraccount (gescheiden van standaardaccount) met least-privilege rechten
    [ ] Toegang tot ITSM-tool, telefooncentrale, remote support en kennisbank

[ ] 2. Processen en veiligheidsafspraken (week 1)
    [ ] Geheimhouding, AVG-verificatie van bellers en wachtwoordbeleid besproken
    [ ] Impact-urgentiematrix, SLA-doelen en escalatiepad naar 2e lijn doorgenomen
    [ ] Minimaal 4 uur meegeluisterd met buddy (telefoon, mail en portaal)

[ ] 3. Praktische vaardigheden (week 2 en 3)
    [ ] Wachtwoordreset en MFA-herstel uitgevoerd volgens verificatieprotocol
    [ ] Basisdiagnose netwerk, DNS, Outlook en printer zelfstandig doorlopen
    [ ] Correcte ticketoverdracht naar 2e lijn uitgevoerd inclusief CI-koppeling

[ ] 4. Borging en evaluatie (week 4)
    [ ] Steekproef-audit op 5 afgesloten tickets uitgevoerd en nabesproken
    [ ] Minimaal 1 nieuw of verbeterd kennisartikel opgesteld ter review
```

> [!VERIFIEER] Exacte rollen en beheergroepen (zoals Helpdesk Administrator in Microsoft Entra ID of Active Directory-delegatie) verschillen per organisatie en moeten aansluiten op het geldende least-privilege-beleid.

## Voorbeeld

Ingevuld evaluatieoverzicht aan het einde van week 3 voor een nieuwe eerstelijnsmedewerker binnen `contoso.local` met werkstation `WS-SD-02` en testomgeving op `SRV-01`.

```text output
VOORTGANGSRAPPORTAGE INWERKTRAJECT - WEEK 3
Medewerker    : M. Janssen (Junior Servicedeskmedewerker)
Buddy         : R. Hendriks
Werkstation   : WS-SD-02.contoso.local (10.20.10.22)

Afgeronde mijlpalen:
- Accounts & RBAC  : Standaardaccount + los beheeraccount adm-mjanssen actief
- Meeloopuren      : 6 uur afgerond (telefoon + selfservicewachtrij)
- Afgehandeld (w3) : 42 eerstelijnstickets (FTF: 76%)
- Eerste audit     : 86/100 over 5 willekeurige tickets (norm >= 80)
- Testcase SRV-01  : Rechten op testshare \\SRV-01\Stage-Test correct gecontroleerd

Aandachtspunt week 4:
- Bij bellen voor wachtwoordreset altijd eerst personeelsnummer + manager verifiëren.
Status: GO voor zelfstandige inzet in de eerstelijnsdienst.
```

## Veelvoorkomende fouten

- Een nieuwe medewerker op dag een al volledige domeinbeheerrechten geven in plaats van afgebakende helpdeskrechten.
- De nieuwkomer zonder verificatieprotocol wachtwoorden laten resetten, wat een groot risico vormt voor social engineering.
- Geen vaste buddy aanwijzen, waardoor de medewerker tegenstrijdige werkwijzen van verschillende collega's overneemt.
- Het inwerktraject stopzetten zodra de medewerker de telefoon opneemt, zonder een formele ticket-audit in week 3 of 4 uit te voeren.

## Controle achteraf

Controleer aan het einde van week 4 of alle checklistpunten zijn afgetekend, of tijdelijke testaccounts en testrechten op omgevingen zoals `SRV-01` zijn opgeruimd en of de evaluatie is vastgelegd in het ontwikkelingsdossier.
