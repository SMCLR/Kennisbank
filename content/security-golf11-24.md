---
id: ntds-dit-diefstal-detecteren-voorkomen
title: Diefstal van de AD-database (NTDS.dit) detecteren en voorkomen
category: security
subcategory: Active Directory-beveiliging
description: Hoe aanvallers ntds.dit kopiëren via ntdsutil of schaduwkopieën en welke signalen dat geeft.
kind: procedure
platform: Windows Server (Active Directory)
difficulty: gevorderd
tech: [Active Directory, ntdsutil, Sysmon]
tags: [ntds.dit, ntdsutil, schaduwkopie, domeincontroller, tier 0]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Herkennen wanneer iemand een kopie van de AD-database maakt, en voorkomen dat dit ongemerkt kan. In ntds.dit staan de wachtwoordhashes van alle domeinaccounts. Met een kopie van dat bestand en de SYSTEM-registerhive (nodig voor de ontsleuteling) kan een aanvaller het hele domein overnemen.

## Hoe aanvallers het doen

- Met `ntdsutil` maken ze een IFM-set (Install From Media) of een snapshot. Beheerders gebruiken dit ook legitiem, bijvoorbeeld om een nieuwe domeincontroller op te bouwen:

```text
ntdsutil "activate instance ntds" ifm "create full <map>" quit quit
```

- Het bestand is vergrendeld terwijl de domeincontroller draait. Een aanvaller maakt daarom ook een schaduwkopie van het volume, bijvoorbeeld met `vssadmin` of `diskshadow`, en kopieert ntds.dit daaruit.
- Hiervoor zijn hoge rechten nodig, zoals Domain Admins of Back-upoperators. Ook wie bij de back-ups of virtuele schijven van een domeincontroller kan, heeft de database in handen.

## Signalen

| Signaal | Bron | Waarom verdacht |
|---|---|---|
| `ntdsutil` met `ifm` of `snapshot` in de opdrachtregel | Security-log, gebeurtenis 4688 | Kopie van de database buiten gepland werk |
| Aanmaken van een schaduwkopie op een DC | 4688 of Sysmon-gebeurtenis 1 | Vaak voorbereiding op het kopiëren |
| Een nieuw bestand ntds.dit buiten de databasemap | Sysmon-gebeurtenis 11, indien zo geconfigureerd | Er is een kopie weggeschreven |
| Toegang tot ntds.dit door een onverwacht proces | 4663, met objecttoegangsauditing en een SACL | Normaal gebruiken alleen AD DS en de back-upsoftware het bestand |
| Aanmelding van een beheeraccount vanaf een gewone werkplek | 4624 | Mogelijk gestolen beheeraccount |

Voor 4688 moet de auditing van het maken van processen aanstaan. De opdrachtregel verschijnt alleen als je ook de beleidsinstelling voor het opnemen van de opdrachtregel inschakelt. Zoek op verdachte tools in de afgelopen 24 uur:

```powershell
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4688; StartTime=(Get-Date).AddDays(-1)} |
  Where-Object { $_.Message -match 'ntdsutil|vssadmin|diskshadow' } |
  Format-List TimeCreated, Message
```

## Voorkomen

1. Beperk aanmelden op domeincontrollers tot het Tier 0-beheer.
2. Gebruik voor dagelijks werk geen account met domeinbeheerdersrechten.
3. Stuur Security- en Sysmon-logs naar een centrale locatie waar een beheerder van de domeincontroller ze niet kan wissen.
4. Bescherm back-ups en virtuele schijven van domeincontrollers even streng als de domeincontroller zelf.
5. Leg in de wijzigingsregistratie vast wanneer iemand een IFM-set maakt, en verwijder de set na gebruik.

## Controle achteraf

- Elke `ntdsutil`- en schaduwkopieactie op een DC is verklaard door een back-up of wijziging.
- Uitschakelen van opdrachtregellogging of Sysmon geeft een alarm.
- Met een test op een testdomeincontroller is gecontroleerd dat de verwachte events verschijnen.
- Het wissen van het Security-logboek (gebeurtenis 1102) geeft een alarm.

---
id: golden-saml-adfs-tokenondertekening-beschermen
title: Golden SAML: het tokenondertekeningscertificaat van AD FS beschermen
category: security
subcategory: identiteitsbeveiliging
description: Hoe een gestolen ondertekeningssleutel vervalste aanmeldingen mogelijk maakt en hoe je dit voorkomt.
kind: concept
platform: Windows Server (AD FS)
difficulty: gevorderd
tech: [AD FS, SAML, PowerShell]
tags: [golden saml, ad fs, tokenondertekening, federatie, sleutelbeheer]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom de tokenondertekeningssleutel van AD FS het belangrijkste geheim van de federatie is, en hoe je die beschermt en controleert.

## Waarom dit zwaar weegt

AD FS ondertekent SAML-tokens met een privésleutel. Relying parties, zoals cloudapplicaties, vertrouwen een token omdat de handtekening past bij het publieke certificaat. Wie de privésleutel heeft, kan zelf een geldig token maken voor elke gebruiker, zonder dat er een aanmelding bij AD FS plaatsvindt. Dat heet Golden SAML. Het wachtwoord van de gebruiker is dan niet nodig, en ook MFA wordt omzeild als de relying party de MFA-claim in het token vertrouwt.

## Actieve certificaten controleren

Voer dit uit op de primaire AD FS-server:

```powershell
Get-AdfsCertificate -CertificateType Token-Signing |
  Select-Object IsPrimary, Thumbprint, @{n='Verloopt';e={$_.Certificate.NotAfter}}
```

Vergelijk de thumbprint van het primaire certificaat met het certificaat dat de relying parties vertrouwen.

## Maatregelen

| Maatregel | Doel |
|---|---|
| Sleutel in een HSM (vereist eigen certificaten, zonder automatische rollover) | Sleutel is niet te exporteren |
| AD FS-servers en het serviceaccount behandelen als Tier 0 | Even goed beschermd als domeincontrollers |
| Periodieke rollover van het ondertekeningscertificaat | Beperkt hoe lang een gelekte sleutel bruikbaar is |
| Alarm op wijzigingen aan de configuratie en claimregels | Ongewenste aanpassingen vallen op |
| Overstappen op aanmelden rechtstreeks bij de cloud, bijvoorbeeld Microsoft Entra ID | Er is geen eigen ondertekeningssleutel meer te stelen |

Een rollover breekt aanmeldingen als een relying party het nieuwe certificaat niet kent. Test daarom eerst en plan de rollover in een onderhoudsvenster.

## Bij vermoeden van diefstal

Een gewone rollover is niet genoeg: de oude sleutel blijft werken zolang een relying party hem vertrouwt. Vervang het certificaat volgens de noodprocedure van Microsoft, die bij Entra ID twee keer achter elkaar roteert. Werk alle relying parties bij en trek actieve sessies en vernieuwingstokens in.

Een vervalst token herken je mogelijk aan een aanmelding bij de cloudapplicatie waarvoor AD FS zelf geen token-uitgifte heeft gelogd. Daarvoor moet auditing op AD FS aanstaan.

## Controle achteraf

- Alleen de vastgelegde beheerders kunnen de AD FS-configuratie wijzigen.
- De laatste rollover staat in de kalender en is uitgevoerd.
- Alle relying parties vertrouwen het actieve certificaat en niet langer het oude.
- Wijzigingen aan claimregels zijn in het logboek terug te vinden.

---
id: mfa-registratie-beveiligingsgegevens-afschermen
title: Registratie van MFA-methoden afschermen tegen aanvallers met een gestolen wachtwoord
category: security
subcategory: identiteitsbeveiliging
description: Voorkomen dat een aanvaller zijn eigen authenticator koppelt aan een overgenomen account.
kind: procedure
platform: Microsoft Entra ID
difficulty: gemiddeld
tech: [Microsoft Entra ID, Microsoft Graph PowerShell]
tags: [mfa, authenticatie, registratie, conditional access, accountovername]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een aanvaller met een gestolen wachtwoord kan proberen zelf een MFA-methode te koppelen. Dan houdt MFA hem niet meer tegen. Dit artikel beschrijft hoe je die registratie beperkt en controleert.

## Het gat

Als voor het registreren van een eerste tweede factor alleen een wachtwoord nodig is, kan een aanvaller na phishing zijn eigen telefoon koppelen. Vooral accounts die nog geen MFA-methode hebben, zijn kwetsbaar.

## Maatregelen

1. Maak een beleid voor Voorwaardelijke toegang op de gebruikersactie voor het registreren van beveiligingsgegevens. Eis bijvoorbeeld MFA, of sta registratie alleen toe vanaf vertrouwde locaties. Sluit de noodaccounts uit.
2. Geef nieuwe medewerkers en herstelgevallen een tijdelijke toegangspas (Temporary Access Pass) met een korte geldigheid. Daarmee kunnen zij een methode registreren zonder dat een wachtwoord de enige factor is.
3. Kies waar mogelijk phishingbestendige methoden, zoals FIDO2-sleutels of Windows Hello for Business.
4. Laat de servicedesk bij herstel altijd de identiteit controleren voordat een methode wordt gewist of toegevoegd.

## Methoden van een account bekijken

Hiervoor heb je de Microsoft Graph PowerShell-module nodig en een rol die methoden van andere gebruikers mag lezen.

```powershell
Connect-MgGraph -Scopes 'UserAuthenticationMethod.Read.All'
Get-MgUserAuthenticationMethod -UserId '<gebruiker@domein.nl>' |
  Select-Object Id, @{n='Type';e={$_.AdditionalProperties['@odata.type']}}
```

Wanneer een methode is toegevoegd, zie je in de auditlogboeken van Entra ID. Een registratie vanaf een onbekende locatie of kort na een verdachte aanmelding is een alarmsignaal. Vraag de gebruiker via een bekend kanaal of hij die zelf heeft toegevoegd. Zo niet: verwijder de methode, trek de sessies in en reset het wachtwoord.

## Controle achteraf

- Elke nieuwe verdachte methode is bevestigd door de gebruiker of staat in een servicedeskticket.
- Accounts zonder sterke tweede factor staan op een lijst met een einddatum.
- Het beleid is eerst in de modus voor alleen rapporteren en met een testaccount getest.
- Herstel door de servicedesk wordt gelogd, inclusief de identiteitscontrole.

---
id: event-4648-4672-expliciete-aanmelding-speciale-rechten
title: Expliciete aanmeldingen en speciale rechten volgen met events 4648 en 4672
category: security
subcategory: detectie en monitoring
description: Wat deze events vastleggen en hoe ze helpen bij het opsporen van misbruik van beheeraccounts.
kind: procedure
platform: Windows
difficulty: gemiddeld
tech: [Windows Event Log, auditpol, PowerShell]
tags: [event 4648, event 4672, beheeraccount, speciale rechten, auditing]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zien wanneer iemand met expliciet opgegeven referenties aanmeldt, of wanneer een aanmelding beheerrechten krijgt. Dat helpt bij het opsporen van zijdelingse beweging in een Windows-netwerk.

## Wat de events betekenen

| Event | Betekenis | Typische oorzaak |
|---|---|---|
| 4648 | Aanmeldpoging met expliciet opgegeven referenties | `runas` met een ander account, een geplande taak, of een verbinding met andere referenties naar een server |
| 4672 | Aan de nieuwe aanmelding zijn speciale rechten toegekend | Aanmelding van een beheerder of dienstaccount |

Event 4648 staat op de computer waar de referenties worden gebruikt en noemt het doelsysteem. Event 4672 staat op de computer waar de aanmelding plaatsvindt. Verzamel daarom de logs van werkplekken en servers centraal.

## Auditing controleren

Voer dit uit in een PowerShell-venster als administrator:

```powershell
auditpol /list /subcategory:*
auditpol /get /subcategory:"Logon"
auditpol /get /subcategory:"Special Logon"
```

Op een Nederlandstalige Windows-installatie heten de subcategorieën anders. Gebruik dan de namen uit de eerste opdracht. 4648 valt onder Logon, 4672 onder Special Logon.

## Zoeken in het logboek

4672 van de afgelopen 24 uur, zonder de ingebouwde systeemaccounts en computeraccounts:

```powershell
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4672; StartTime=(Get-Date).AddDays(-1)} |
  Where-Object { "$($_.Properties[0].Value)" -notin 'S-1-5-18','S-1-5-19','S-1-5-20' -and
                 $_.Properties[1].Value -notlike '*$' } |
  Select-Object TimeCreated, @{n='Account';e={$_.Properties[1].Value}}
```

4648 met bronaccount, gebruikt account en doelserver:

```powershell
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4648; StartTime=(Get-Date).AddDays(-1)} |
  Select-Object TimeCreated,
    @{n='Door';e={$_.Properties[1].Value}},
    @{n='Gebruikt';e={$_.Properties[5].Value}},
    @{n='Doel';e={$_.Properties[8].Value}}
```

Filter daarna de ruis weg die bij jouw omgeving hoort en kijk naar beheeraccounts op onverwachte tijden of apparaten.

## Controle achteraf

- Auditing voor Logon en Special Logon staat aan, en het Security-logboek is groot genoeg of wordt doorgestuurd.
- Een testaanmelding met `runas` levert een 4648-event op.
- Elke afwijking in beheeraanmeldingen is met de beheerder besproken.
- Beheeraccounts melden zich alleen aan vanaf vastgelegde beheerwerkstations.

---
id: persoonsgegevens-opsporen-fileservers-cloud
title: Persoonsgegevens opsporen op fileservers en in cloudopslag
category: security
subcategory: gegevensbescherming
description: Met scans en zoekpatronen vinden waar BSN's en andere persoonsgegevens onbedoeld zijn opgeslagen.
kind: procedure
platform: Windows
difficulty: gemiddeld
tech: [PowerShell, Windows Server, Microsoft Purview]
tags: [persoonsgegevens, bsn, avg, fileserver, data minimalisatie]
wp: [B1-K1-W3, B1-K3-W1]
status: general
source: Autoriteit Persoonsgegevens | https://autoriteitpersoonsgegevens.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vinden waar persoonsgegevens staan die daar niet thuishoren, zodat je ze verwijdert, beschermt of met de eigenaar bespreekt.

## Aanpak

1. Vraag schriftelijk toestemming voor de scan en betrek de privacyfunctionaris.
2. Bepaal welke gegevens je zoekt, bijvoorbeeld BSN of IBAN. Begin met één categorie.
3. Leg vast welke mappen je scant en welke je uitsluit.
4. Combineer het patroon met een extra controle. Een losse reeks van negen cijfers levert veel valse treffers op; een BSN moet ook voldoen aan de elfproef.

Dit script geeft de bestanden met minstens één mogelijk BSN, zonder de gevonden waarden te tonen. De map `C:\Beveiliging` moet al bestaan.

```powershell
function Test-Bsn([string]$n) {
  $som = 0
  for ($i = 0; $i -lt 8; $i++) { $som += (9 - $i) * [int]"$($n[$i])" }
  $som -= [int]"$($n[8])"
  $som -ne 0 -and $som % 11 -eq 0
}

Get-ChildItem -Path 'D:\Groepsschijf' -Recurse -File -Include *.txt, *.csv, *.log |
  Where-Object {
    Select-String -LiteralPath $_.FullName -Pattern '\b\d{9}\b' -AllMatches |
      ForEach-Object { $_.Matches.Value } |
      Where-Object { Test-Bsn $_ } |
      Select-Object -First 1
  } |
  Select-Object FullName |
  Export-Csv -Path 'C:\Beveiliging\scan-bsn.csv' -NoTypeInformation
```

`Select-String` leest alleen platte tekst. Word-, Excel- en pdf-bestanden mis je hiermee; gebruik daarvoor een tool die deze formaten kan lezen, zoals Microsoft Purview. Sla het rapport op een beperkt toegankelijke locatie op en scan buiten de piekuren.

Voor cloudopslag gebruik je de classificatie van het cloudplatform. Test een DLP-beleid eerst in de simulatiemodus en schakel pas daarna blokkades in.

## Omgaan met de uitkomst

| Situatie | Actie |
|---|---|
| Gegevens zijn niet nodig | Verwijderen, na afstemming met de eigenaar |
| Gegevens zijn nodig maar staan verkeerd | Verplaatsen naar een beveiligde locatie met beperkte toegang |
| Gegevens staan in een open share | Toegang direct beperken en melden als mogelijk datalek |

Waarschuwing: verwijderen is vaak niet terug te draaien. Verwijder pas na schriftelijke bevestiging van de eigenaar en houd rekening met wettelijke bewaartermijnen.

## Controle achteraf

- Het scanrapport heeft beperkte toegang en wordt na afhandeling verwijderd.
- Elke treffer heeft een besluit: verwijderd, verplaatst of verklaard.
- Het zoekpatroon is getest met fictieve gegevens.
- De scan is na de maatregelen herhaald en levert geen onverklaarde treffers op.

---
id: three-lines-model-drie-verdedigingslinies
title: Three Lines Model: drie lijnen in informatiebeveiliging
category: security
subcategory: governance
description: De rolverdeling tussen uitvoering, toezicht en onafhankelijke audit in risicobeheer.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [ISO 27001, Interne audit]
tags: [three lines, risicobeheer, interne audit, governance, verantwoordelijkheden]
wp: [B1-K1-W1, B1-K3-W2]
status: general
source: The IIA | https://www.theiia.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen wie in een organisatie welke rol heeft bij informatiebeveiliging, zodat taken niet dubbel gedaan worden en niet blijven liggen.

## Het model

Het Three Lines Model van het Institute of Internal Auditors (IIA), versie 2020, beschrijft drie lijnen. Het is de opvolger van het model van de drie verdedigingslinies (three lines of defence), een naam die je nog vaak tegenkomt.

| Lijn | Rol | Voorbeelden |
|---|---|---|
| Eerste lijn | Voert uit en beheert risico's in het dagelijks werk | Systeembeheerders, applicatiebeheerders, ontwikkelaars |
| Tweede lijn | Stelt kaders, adviseert en houdt toezicht | Security officer, risicomanager, compliance |
| Derde lijn | Toetst onafhankelijk of het werkt | Interne audit |

De eerste en tweede lijn horen bij het management. Boven de drie lijnen staat het besturende orgaan (bestuur of raad van toezicht), dat eindverantwoording aflegt. Externe auditors staan buiten het model: zij geven aanvullende zekerheid, maar vervangen de interne audit niet.

## Waar het misgaat

- De tweede lijn voert het werk van de eerste lijn zelf uit. Daardoor voelt de eerste lijn zich geen eigenaar van de maatregel en controleert de tweede lijn haar eigen werk.
- De eerste lijn gaat ervan uit dat de tweede lijn de risico's afvangt.
- De derde lijn beslist mee over maatregelen en verliest daardoor haar onafhankelijkheid.

## Toepassen in de praktijk

1. Leg per beveiligingsmaatregel vast wie de eigenaar in de eerste lijn is.
2. Leg vast wie in de tweede lijn toezicht houdt en hoe vaak.
3. Plan minstens jaarlijks een audit door iemand die niet aan de maatregel meewerkt.
4. Rapporteer de uitkomsten van alle drie de lijnen aan het bestuur in één overzicht.

In een kleine organisatie zonder eigen auditafdeling kun je de toetsing laten doen door een collega van een andere afdeling of door een externe partij. Het gaat erom dat de toetser zijn eigen werk niet beoordeelt.

## Controle achteraf

- Elke maatregel in het risicoregister heeft precies één eigenaar in de eerste lijn.
- Het toezicht van de tweede lijn staat in een kalender.
- De auditplanning bevat minstens één controle door iemand buiten de uitvoering.
- Overlap tussen de lijnen is besproken en vastgelegd.

---
id: opschonen-of-herinstalleren-na-malware
title: Opschonen of herinstalleren na een malware-infectie: de afweging
category: security
subcategory: incidentrespons
description: Wanneer verwijderen voldoende is en wanneer een systeem volledig opnieuw moet worden opgebouwd.
kind: procedure
platform: Windows en Linux
difficulty: gevorderd
tech: [Windows Defender, PowerShell, systemd]
tags: [malware, herinstallatie, incidentrespons, persistentie, herstel]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: NCSC | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Kiezen tussen schoonmaken en opnieuw installeren. Schoonmaken lijkt sneller, maar een aanvaller met beheerrechten kan een achterdeur achterlaten die je niet ziet.

## Vuistregels

| Situatie | Advies |
|---|---|
| Losse adware of een verdacht bestand dat niet is uitgevoerd | Verwijderen en controleren |
| De aanvaller heeft beheerrechten gehad (admin of root) | Herinstalleren |
| Kwaadaardige geplande taken, services of opstartitems gevonden | Herinstalleren |
| Domeincontroller of beheerserver is geraakt | Opnieuw opbouwen vanuit een schone bron |
| Gedrag dat je niet kunt verklaren | Herinstalleren |

## Persistentie zoeken

Windows (als administrator):

```powershell
Get-ScheduledTask | Where-Object State -ne 'Disabled' |
  Select-Object TaskPath, TaskName, @{n='Programma';e={$_.Actions.Execute}}
Get-CimInstance Win32_StartupCommand | Select-Object Name, Command, Location
Get-CimInstance Win32_Service | Where-Object StartMode -eq 'Auto' | Select-Object Name, PathName
Get-CimInstance -Namespace root/subscription -ClassName __EventConsumer
```

Linux:

```bash
sudo cat /etc/crontab
sudo ls -la /etc/cron.d /etc/cron.hourly /etc/cron.daily /var/spool/cron
sudo ls -la /var/spool/cron/crontabs   # Debian en Ubuntu
systemctl list-unit-files --state=enabled
systemctl list-timers --all
sudo find /root /home -name authorized_keys
```

Een schone lijst bewijst niet dat het systeem schoon is. Een volledige Defender-scan met `Start-MpScan -ScanType FullScan` vindt bekende malware, maar mist mogelijk maatwerk. Vergelijk daarom met een referentiesysteem van dezelfde versie.

## Het besluit uitvoeren

1. Isoleer het systeem van het netwerk.
2. Leg vast welke accounts zijn gebruikt en met welke systemen er contact was.
3. Maak een forensische kopie voordat je iets opruimt.
4. Wijzig vanaf een schoon apparaat de wachtwoorden en sleutels die op het systeem zijn gebruikt. Gebruik de nieuwe niet op het besmette systeem.
5. Herinstalleer vanuit een vertrouwde installatiebron. Waarschuwing: dit wist de schijf, dus controleer eerst of de forensische kopie en de benodigde gegevens veilig zijn.
6. Zet gegevens uit een back-up die tijdens de infectie is gemaakt pas terug na controle.

## Controle achteraf

- De herinstallatie is gedaan vanuit een vastgelegde bron.
- Geen geplande taak, service of opstartitem staat zonder verklaring in de lijst.
- De gebruikte wachtwoorden en sleutels zijn vervangen.
- Het incident staat in het logboek met het besluit en de reden.

---
id: cloud-kostenwaarschuwingen-beveiligingssignaal
title: Kostenwaarschuwingen in de cloud als beveiligingssignaal
category: security
subcategory: cloudbeveiliging
description: Hoe onverwachte kostenstijgingen misbruik van cloudaccounts kunnen verraden en hoe je budgetalerts instelt.
kind: procedure
platform: Cloud (AWS, Azure, Google Cloud)
difficulty: gemiddeld
tech: [AWS CLI, AWS Budgets, Azure Cost Management]
tags: [cloud, kosten, budgetalert, misbruik, anomalie]
wp: [B1-K2-W1, B1-K3-W2]
status: general
source: AWS | https://aws.amazon.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een onverwachte kostenstijging behandelen als mogelijk beveiligingssignaal. Gestolen cloudsleutels worden vaak gebruikt voor zware rekentaken, zoals cryptomining, of voor grote hoeveelheden uitgaand dataverkeer.

## Waarom kosten iets verraden

- Een aanvaller start instanties in regio's die jouw organisatie niet gebruikt.
- Er verschijnen onbekende en dure instancetypen.
- Uitgaand dataverkeer groeit zonder dat een applicatie dat verklaart.

Kostengegevens lopen uren tot ongeveer een dag achter, en een budget stopt de uitgaven niet vanzelf. Zie het als aanvulling op monitoring van de auditlogs.

## Budgetalerts instellen

Maak per account of abonnement een budget en stuur de meldingen naar een gedeelde mailbox of ticketsysteem:

- AWS: AWS Budgets, met een melding bij 80 en bij 100 procent van het budgetbedrag. Cost Anomaly Detection meldt daarnaast ongewone patronen.
- Azure: Cost Management, met een budget en meldingen naar de beheerders.
- Google Cloud: budgetten en meldingen op het factureringsaccount.

Kosten per dienst en per regio bekijken met de AWS CLI. Cost Explorer moet zijn ingeschakeld en elke API-aanvraag kost een klein bedrag. De einddatum telt niet mee.

```bash
aws ce get-cost-and-usage --time-period Start=2026-11-01,End=2026-12-01 --granularity DAILY --metrics UnblendedCost --group-by Type=DIMENSION,Key=SERVICE
aws ce get-cost-and-usage --time-period Start=2026-11-01,End=2026-12-01 --granularity DAILY --metrics UnblendedCost --group-by Type=DIMENSION,Key=REGION
```

## Reageren op een melding

1. Controleer welke accounts, diensten en regio's de kosten veroorzaken.
2. Bekijk de auditlogs (CloudTrail, Azure Activity Log, Cloud Audit Logs) op recente aanmeldingen en nieuwe resources.
3. Zet een verdachte sleutel direct uit, maar verwijder hem nog niet. Bij AWS:

```bash
aws iam update-access-key --user-name <gebruikersnaam> --access-key-id <sleutel-id> --status Inactive
```

4. Trek ook tijdelijke sessies in die met de sleutel zijn aangemaakt en controleer of er nieuwe gebruikers of sleutels zijn gemaakt.
5. Leg de configuratie van onbekende resources vast en stop ze daarna.

## Controle achteraf

- Elk account of abonnement heeft een budgetmelding.
- Meldingen gaan naar een mailbox die iemand actief bewaakt.
- De ontvangst van meldingen is getest met een tijdelijk laag budget.
- Elke afwijking is verklaard of als incident geregistreerd.

---
id: certificaattypen-dv-ov-ev-validatie
title: Certificaattypen DV, OV en EV: wat ze wel en niet bewijzen
category: security
subcategory: cryptografie
description: De verschillen in validatieniveau van TLS-certificaten en waarom een slotje geen betrouwbaarheid garandeert.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [TLS, X.509, OpenSSL]
tags: [tls, certificaat, dv, ov, ev, phishing]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: CA/Browser Forum | https://cabforum.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen wat een certificaat over de eigenaar van een website zegt en wat niet. Een slotje in de browser betekent alleen dat de verbinding versleuteld is met een certificaat dat de browser vertrouwt voor dat domein.

## De drie niveaus

| Type | Wat de CA controleert | Wat het bewijst |
|---|---|---|
| DV (Domain Validated) | Dat de aanvrager het domein beheert | Controle over het domein, niets over een organisatie |
| OV (Organization Validated) | Het domein en het bestaan van de organisatie | Een geregistreerde organisatie achter het domein |
| EV (Extended Validation) | Een uitgebreidere controle van de organisatie volgens strengere regels | Zelfde als OV, met zwaardere controles; browsers tonen dit nauwelijks nog |

Een phishingsite kan gewoon een DV-certificaat krijgen. Het slotje is daarom geen bewijs dat de site te vertrouwen is. Controleer de domeinnaam.

## Het type zelf controleren

```bash
openssl s_client -connect <hostnaam>:443 -servername <hostnaam> </dev/null 2>/dev/null | openssl x509 -noout -subject -issuer
openssl s_client -connect <hostnaam>:443 -servername <hostnaam> </dev/null 2>/dev/null | openssl x509 -noout -text | grep -A6 'Certificate Policies'
```

Vervang `<hostnaam>` door de naam van de website. Het type herken je aan de OID in de Certificate Policies:

| Type | OID |
|---|---|
| DV | 2.23.140.1.2.1 |
| OV | 2.23.140.1.2.2 |
| EV | 2.23.140.1.1 |

Bij OV en EV staat bovendien een organisatienaam (`O=`) in het subject. Bij DV ontbreekt die.

## Praktisch gebruik

- Voor veel websites is DV voldoende, zolang TLS goed is ingericht. De versleuteling is bij alle drie de typen even sterk te maken.
- Bij een inlogpagina let je op de domeinnaam, niet op het slotje.
- Voor een eigen interne CA leg je vast welke velden verplicht zijn en wat ze betekenen. De publieke niveaus DV, OV en EV zijn daar niet op van toepassing.

## Controle achteraf

- Het certificaattype van de eigen websites is bekend en vastgelegd.
- Medewerkers weten dat een slotje geen controle van de domeinnaam vervangt.
- Het beleid van de interne CA beschrijft de verplichte velden.
- Verlopende certificaten worden op tijd vervangen.

---
id: shamir-secret-sharing-geheim-verdelen
title: Shamir's Secret Sharing: een geheim verdelen over meerdere beheerders
category: security
subcategory: cryptografie
description: Hoe je een sleutel of noodwachtwoord zo splitst dat alleen een minimumaantal personen het kan herstellen.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [ssss, Debian, Linux]
tags: [shamir, secret sharing, sleutelbeheer, noodwachtwoord, drempelwaarde]
wp: [B1-K3-W1, B1-K3-W2]
status: general
source: Debian | https://www.debian.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een geheim, zoals een noodwachtwoord of de wachtwoordzin van een back-upsleutel, zo verdelen dat niemand het alleen kan gebruiken. Een voorbeeld is 3 van 5: pas met drie aandelen is het geheim te herstellen.

## Werking

Shamir's Secret Sharing verwerkt het geheim in een polynoom. Elke deelnemer krijgt een punt op die kromme. Met het afgesproken aantal punten is de polynoom, en dus het geheim, te berekenen. Met minder punten krijgt niemand informatie over de inhoud van het geheim.

## Splitsen en herstellen met ssss

Het pakket `ssss` staat in de standaardrepositories van Debian en Ubuntu. Installeer het voordat je het systeem van het netwerk haalt:

```bash
sudo apt install ssss
```

Splitsen in 3 van 5:

```bash
ssss-split -t 3 -n 5
```

Het programma vraagt om het geheim, van maximaal 128 ASCII-tekens. Typ het bij die vraag in en geef het niet door met `echo` en een pipe, want dan komt het in de shellgeschiedenis. De vijf aandelen verschijnen op het scherm: zorg dat niemand meekijkt of het scherm vastlegt.

Herstellen gaat met:

```bash
ssss-combine -t 3
```

Vul drie aandelen in, één per regel. Waarschuwing: het herstelde geheim verschijnt leesbaar op het scherm. Doe splitsen en herstellen daarom op een geïsoleerd systeem, niet op een werkplek die door meer mensen wordt gebruikt.

## Ontwerpregels

| Keuze | Advies |
|---|---|
| Drempel | Een te lage drempel maakt samenspannen makkelijk; een te hoge drempel maakt herstel onmogelijk als mensen wegvallen |
| Aandelen | Elk aandeel op een apart medium, bij een andere persoon |
| Test | Herstel minstens één keer met een testgeheim |
| Personeelswijziging | Wijzig het geheim zelf en verdeel het nieuwe geheim; oude aandelen blijven anders geldig |

Alleen opnieuw splitsen van hetzelfde geheim helpt niet: wie genoeg oude aandelen verzamelt, kan het nog steeds herstellen.

## Controle achteraf

- Het aantal aandelen en de drempel staan in het beheerdocument.
- Elke aandeelhouder heeft zijn aandeel ontvangen en bevestigd.
- Een testherstel is gelukt en vastgelegd.
- Na het vertrek van een aandeelhouder is het geheim gewijzigd en opnieuw verdeeld.
