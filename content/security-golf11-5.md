---
id: kql-basis-hunting-sentinel-defender
title: KQL-basis voor hunting in Microsoft Sentinel en Defender
category: security
subcategory: detectie en monitoring
description: De belangrijkste KQL-operatoren zoals where, summarize en join, toegepast op aanmeld- en procesdata.
kind: reference
platform: Microsoft Sentinel en Microsoft Defender XDR
difficulty: gemiddeld
tech: [KQL, Microsoft Sentinel, Microsoft Defender]
tags: [kql, hunting, sentinel, advanced hunting, signinlogs]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: Microsoft Learn - Kusto Query Language | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Kusto Query Language (KQL) doorzoek je logtabellen in Microsoft Sentinel en in Advanced hunting van Defender XDR. Een query leest van boven naar beneden: je begint met een tabel en elke `|` geeft het resultaat door aan de volgende operator.

## Belangrijkste operatoren

| Operator | Doet |
| --- | --- |
| `where` | Rijen filteren |
| `project` | Kolommen kiezen |
| `extend` | Berekende kolom toevoegen |
| `summarize` | Groeperen en tellen (`count()`, `dcount()`, `make_set()`) |
| `join` | Twee resultaten koppelen op een sleutel |
| `top` | De hoogste of laagste N rijen |

`has` zoekt op hele termen en is meestal sneller dan `contains`, dat ook delen van woorden vindt. Defender-tabellen gebruiken `Timestamp`, Sentinel-tabellen `TimeGenerated`.

## Aanmelddata (Sentinel)

Eén IP-adres met foute wachtwoorden voor veel accounts wijst op password spraying. `ResultType` 50126 betekent een ongeldige gebruikersnaam of een ongeldig wachtwoord.

```kql
SigninLogs
| where TimeGenerated > ago(24h)
| where ResultType == "50126"
| summarize Pogingen = count(), Accounts = dcount(UserPrincipalName) by IPAddress, bin(TimeGenerated, 1h)
| where Accounts > 10
| order by Accounts desc
```

## Procesdata (Defender)

```kql
DeviceProcessEvents
| where Timestamp > ago(7d)
| where InitiatingProcessFileName in~ ("winword.exe", "excel.exe", "outlook.exe")
| where FileName in~ ("powershell.exe", "cmd.exe", "wscript.exe", "mshta.exe")
| project Timestamp, DeviceName, DeviceId, AccountName, FileName, ProcessCommandLine
```

## Koppelen met join

Zoek verbindingen die kort na het starten van PowerShell vanuit dat proces zijn gemaakt.

```kql
DeviceProcessEvents
| where Timestamp > ago(1d) and FileName =~ "powershell.exe"
| project ProcesTijd = Timestamp, DeviceId, DeviceName, ProcessId, ProcessCommandLine
| join kind=inner (
    DeviceNetworkEvents
    | where Timestamp > ago(1d)
    | project NetTijd = Timestamp, DeviceId, ProcessId = InitiatingProcessId, RemoteIP, RemoteUrl
) on DeviceId, ProcessId
| where NetTijd between (ProcesTijd .. (ProcesTijd + 10m))
```

## Veelvoorkomende fouten

- Geen tijdfilter bovenaan, waardoor de query traag is of afbreekt.
- `kind` weglaten bij `join`: de standaard is `innerunique`, die links dubbele sleutels verwijdert.
- `==` gebruiken terwijl hoofdletters mogen verschillen; gebruik dan `=~`.

## Controle achteraf

1. Test de query op een bekend voorbeeld, zodat je weet dat nul treffers echt iets betekent.
2. Controleer met `take 10` of de tabel gevuld is.
3. Bewaar de query met hypothese en tijdvak.

---
id: bloodhound-ad-aanvalspaden-verdedigend
title: AD-aanvalspaden in kaart brengen met BloodHound (verdedigend gebruik)
category: security
subcategory: identiteit en toegang
description: Hoe BloodHound relaties tussen accounts, groepen en computers zichtbaar maakt, zodat je riskante paden kunt afsluiten.
kind: procedure
platform: Windows Server Active Directory
difficulty: gevorderd
tech: [BloodHound, Active Directory]
tags: [bloodhound, sharphound, aanvalspad, active directory, tiering]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: BloodHound documentatie (SpecterOps) | https://bloodhound.specterops.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Rechten in Active Directory stapelen zich op. BloodHound toont ze als een grafiek, zodat je ziet via welke tussenstappen een gewoon account bij Domain Admins kan komen. Als beheerder gebruik je dat om die paden te verbreken.

> [!WAARSCHUWING] Verzamel alleen met schriftelijke toestemming en meld vooraf bij het securityteam wanneer je dat doet. Beveiligingssoftware ziet de collector terecht als verdacht. De uitvoer is een routekaart voor aanvallers: bewaar die versleuteld en met beperkte toegang.

## Onderdelen

| Onderdeel | Taak |
| --- | --- |
| BloodHound Community Edition | Webinterface en grafiekdatabase |
| SharpHound | Verzamelt AD-gegevens |
| AzureHound | Verzamelt Entra ID- en Azure-gegevens |

## Stappen

1. Installeer BloodHound CE op een afgeschermde beheermachine volgens de officiële handleiding.
2. Download SharpHound vanuit de BloodHound-interface, zodat de versies bij elkaar passen.
3. Verzamel. `DCOnly` haalt alleen gegevens bij domeincontrollers op en benadert geen werkstations.

```powershell
.\SharpHound.exe --CollectionMethods DCOnly
```

Sessies en rechtstreeks uitgelezen lokale groepen van computers ontbreken dan. Gebruik daarvoor `All`, maar alleen als dat is afgesproken.

4. Importeer het zip-bestand en gebruik de meegeleverde query's, of zoek zelf:

```text
MATCH p=shortestPath((u:User)-[*1..]->(g:Group))
WHERE g.objectid ENDS WITH "-512"
RETURN p LIMIT 25
```

## Relaties beoordelen

| Relatie | Risico | Maatregel |
| --- | --- | --- |
| `GenericAll`, `WriteDacl`, `WriteOwner` | Volledige controle te verkrijgen | ACL opschonen |
| `ForceChangePassword` | Wachtwoord overnemen | Delegatie beperken tot de juiste OU |
| `AddMember` | Leden aan een groep toevoegen | Groepsbeheer beperken |
| `HasSession` | Beheerderssessie op een gewone pc | Tiering invoeren |
| `AdminTo` | Zijwaarts bewegen | Lokale beheerdersgroepen opschonen, LAPS |

## Veelvoorkomende fouten

- Alle bevindingen tegelijk willen oplossen. Begin bij knooppunten waar veel paden doorheen lopen.
- Rechten verwijderen zonder te weten welke dienst ze gebruikt.
- De zip en de database na afloop laten staan.

## Controle achteraf

1. Verzamel opnieuw na de wijzigingen en controleer dat het pad niet meer bestaat.
2. Leg per verbroken pad eigenaar en wijziging vast.
3. Bevestig dat de uitvoerbestanden volgens afspraak zijn opgeruimd.

---
id: adcs-certificaatsjablonen-esc1
title: Kwetsbare AD CS-certificaatsjablonen herkennen (ESC1 en verwante)
category: security
subcategory: identiteit en toegang
description: Welke sjablooninstellingen een gewone gebruiker een beheerderscertificaat laten aanvragen en hoe je ze herstelt.
kind: reference
platform: Windows Server met AD CS
difficulty: gevorderd
tech: [AD CS, Active Directory, certutil]
tags: [esc1, esc4, certificaatsjabloon, privilege escalation, pki]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: Microsoft Learn - Active Directory Certificate Services | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een certificaat met een aanmelddoel werkt als inlogmiddel. Mag de aanvrager zelf bepalen voor wie het geldt, dan kan een gewone gebruiker zich als beheerder voordoen. Met dit overzicht herken je die sjablonen aan hun instellingen.

## ESC1: alle voorwaarden tegelijk

| Instelling in `certtmpl.msc` | Gevaarlijke waarde |
| --- | --- |
| Subject Name | Supply in the request |
| Extensions, Application Policies | Client Authentication, Smart Card Logon, PKINIT Client Authentication, Any Purpose of leeg |
| Security | Enroll voor Domain Users, Authenticated Users of Domain Computers |
| Issuance Requirements, goedkeuring | Geen goedkeuring door certificaatbeheerder |
| Issuance Requirements, handtekeningen | Geen verplichte geautoriseerde handtekeningen |

Het sjabloon moet bovendien op een CA zijn gepubliceerd. Valt één voorwaarde weg, dan werkt deze route niet meer.

## Verwante varianten

| Naam | Zwakke plek |
| --- | --- |
| ESC2 | Sjabloon met Any Purpose of zonder EKU |
| ESC3 | Certificate Request Agent: namens anderen aanvragen |
| ESC4 | Gewone gebruikers mogen het sjabloon wijzigen |
| ESC6 | CA accepteert een SAN uit de aanvraagattributen |
| ESC8 | NTLM-relay naar webinschrijving |

## Controleren

Bekijk welke sjablonen de CA uitgeeft en inspecteer er een.

```powershell
certutil -CATemplates
certutil -v -dstemplate <sjabloonnaam>
```

Controleer voor ESC6 op de CA of `EDITF_ATTRIBUTESUBJECTALTNAME2` in de vlaggen staat.

```powershell
certutil -getreg policy\EditFlags
```

## Herstellen

1. Zet Subject Name op *Build from this Active Directory information*.
2. Moet de aanvrager de naam opgeven (bijvoorbeeld bij webservers), beperk Enroll tot een aparte groep en eis goedkeuring.
3. Verwijder aanmeld-EKU's die niet nodig zijn.
4. Haal Write-, Full Control-, WriteDacl- en WriteOwner-rechten van brede groepen weg.
5. Trek ongebruikte sjablonen terug op elke CA.

Staat de ESC6-vlag aan, schakel die dan uit en herstart de CA-service:

```powershell
certutil -setreg policy\EditFlags -EDITF_ATTRIBUTESUBJECTALTNAME2
Restart-Service certsvc
```

## Veelvoorkomende fouten

- Het sjabloon aanpassen maar eerder uitgegeven certificaten niet controleren en zo nodig intrekken.
- Alleen Domain Users controleren en geneste groepen overslaan.

## Controle achteraf

1. Een testaccount zonder rechten kan het sjabloon niet meer met een zelfgekozen naam aanvragen.
2. Het CA-overzicht met uitgegeven certificaten bevat geen onverklaarde namen.
3. De bestaande toepassingen kunnen hun certificaat nog vernieuwen.

---
id: adminsdholder-sdprop-controleren
title: AdminSDHolder en SDProp: beschermde AD-objecten begrijpen en controleren
category: security
subcategory: identiteit en toegang
description: Hoe je controleert of de ACL van AdminSDHolder niet is misbruikt en welke accounts ten onrechte nog adminCount dragen.
kind: procedure
platform: Windows Server Active Directory
difficulty: gevorderd
tech: [Active Directory, PowerShell]
tags: [adminsdholder, sdprop, admincount, persistentie, acl-controle]
wp: [P2-K2-W2]
status: general
source: Microsoft Learn - Protected accounts and groups | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

SDProp draait op de PDC-emulator, standaard elk uur, en zet de ACL van `CN=AdminSDHolder,CN=System` op beschermde accounts en groepen. Wie een recht aan AdminSDHolder toevoegt, krijgt dat dus op alle beheerdersobjecten, en verwijderen op het account zelf helpt niet. Daarom controleer je de bron.

## Stap 1: ACL van AdminSDHolder vastleggen

```powershell
Import-Module ActiveDirectory
$dn = (Get-ADDomain).DistinguishedName
(Get-Acl "AD:\CN=AdminSDHolder,CN=System,$dn").Access |
    Select-Object IdentityReference, ActiveDirectoryRights, AccessControlType, ObjectType |
    Sort-Object IdentityReference |
    Export-Csv C:\Audit\adminsdholder.csv -NoTypeInformation
```

Vergelijk met een eerdere, goedgekeurde export. Elk persoonlijk account, serviceaccount of onbekende groep met schrijfrechten vraagt uitleg.

## Stap 2: achtergebleven adminCount zoeken

SDProp zet `adminCount` niet terug wanneer iemand uit een beschermde groep gaat.

```powershell
$sid = (Get-ADDomain).DomainSID.Value
$root = (Get-ADForest).RootDomain
$rootSid = (Get-ADDomain $root).DomainSID.Value
$groepen = 'S-1-5-32-544','S-1-5-32-548','S-1-5-32-549','S-1-5-32-550',
    'S-1-5-32-551','S-1-5-32-552',"$sid-512","$sid-516","$sid-521","$sid-526"

$leden = @($groepen | ForEach-Object { Get-ADGroupMember $_ -Recursive })
$leden += "$rootSid-518","$rootSid-519","$rootSid-527" |
    ForEach-Object { Get-ADGroupMember $_ -Recursive -Server $root }

Get-ADUser -Filter 'adminCount -eq 1' |
    Where-Object { $_.SID.Value -notin $leden.SID.Value -and $_.SamAccountName -ne 'krbtgt' } |
    Select-Object SamAccountName, Enabled, DistinguishedName
```

## Stap 3: herstellen

Controleer eerst per account of het echt geen beschermd lidmaatschap meer heeft. Wis dan het attribuut en zet overerving weer aan.

```powershell
Set-ADUser <account> -Clear adminCount
dsacls "<distinguishedName>" /P:N
```

Loop daarna ook de expliciete rechten op dat object na: de gekopieerde regels blijven staan.

## Stap 4: wijzigingen bewaken

Schakel auditing van *Directory Service Changes* in en zet een SACL op AdminSDHolder. Wijzigingen verschijnen dan als event 5136 op de domeincontroller.

## Veelvoorkomende fouten

- Alleen de accounts opschonen en de ACL van AdminSDHolder nooit bekijken.
- Groepen op Engelse naam zoeken in een anderstalig domein; SID's werken altijd.

## Controle achteraf

1. De nieuwe ACL-export is gelijk aan de goedgekeurde versie.
2. Na een SDProp-ronde is `adminCount` niet teruggekomen bij herstelde accounts.
3. Bevindingen en besluiten staan in het ticket.

---
id: autorisatiereview-recertificatie
title: Periodieke autorisatiereview (recertificatie) uitvoeren en vastleggen
category: security
subcategory: identiteit en toegang
description: Rechten per systeem laten bevestigen door eigenaren, afwijkingen intrekken en het resultaat aantoonbaar vastleggen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Active Directory, Microsoft Entra ID]
tags: [recertificatie, autorisatiereview, access review, least privilege, audit]
wp: [P2-K2-W2]
status: general
source: NCSC | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Mensen wisselen van functie en projecten eindigen, maar rechten blijven vaak staan. Bij een review bevestigt de eigenaar van een systeem of gegevensset wie nog toegang nodig heeft. IT levert de gegevens en voert wijzigingen uit; de eigenaar beslist.

## Voorbereiding

| Onderdeel | Keuze |
| --- | --- |
| Scope | Systemen en groepen, hoogste risico eerst |
| Eigenaar | Eén benoemde persoon per systeem |
| Frequentie | Bijvoorbeeld beheerrechten per kwartaal, overige jaarlijks |
| Peildatum | Datum van de export |
| Geen reactie | Vooraf afspreken: escaleren of intrekken |

## Procedure

1. Exporteer de huidige rechten. Voorbeeld voor een AD-groep:

```powershell
Get-ADGroupMember -Identity "<groep>" -Recursive |
    Where-Object objectClass -eq 'user' |
    Get-ADUser -Properties Title, Department, LastLogonDate |
    Select-Object SamAccountName, Name, Enabled, Title, Department, LastLogonDate |
    Export-Csv C:\Review\groep.csv -NoTypeInformation -Encoding UTF8
```

Computers en serviceaccounts van het type gMSA vallen buiten dit filter; controleer die apart.

2. Voeg kolommen toe: `Besluit` (behouden, intrekken, aanpassen), `Reden`, `Beoordelaar`, `Datum`.
3. Stuur elke eigenaar alleen zijn eigen lijst, met een uiterste datum.
4. Laat niemand zijn eigen toegang goedkeuren.
5. Voer intrekkingen uit via een wijzigingsticket.
6. Exporteer opnieuw en vergelijk met de besluiten.

In Microsoft Entra ID kun je dit automatiseren met access reviews. Daarvoor is een aanvullende licentie nodig (Entra ID P2 of Entra ID Governance).

## Bewijs bewaren

Bewaar per ronde in een map met beperkte toegang:

- de export op de peildatum;
- de ingevulde besluiten met naam en datum;
- de ticketnummers van de wijzigingen;
- de export na uitvoering;
- openstaande uitzonderingen met einddatum.

## Veelvoorkomende fouten

- Alles in één keer aanbieden, waardoor eigenaren blind akkoord geven.
- Alleen groepen bekijken en directe rechten op mappen, mailboxen en applicaties vergeten.
- Technische groepsnamen tonen zonder uitleg over wat ze toestaan.
- Besluiten verzamelen maar niet uitvoeren.

## Controle achteraf

1. Elke regel heeft een besluit en een beoordelaar.
2. Elke intrekking is zichtbaar in de nieuwe export.
3. Een steekproef bevestigt dat de toegang in het systeem zelf weg is.
4. De volgende reviewdatum staat in de planning.

---
id: gelekte-wachtwoorden-hibp
title: Gelekte wachtwoorden en accounts opsporen met Have I Been Pwned
category: security
subcategory: identiteit en toegang
description: Domeinmonitoring en de k-anonimiteitscontrole van wachtwoorden gebruiken om gelekte inloggegevens te vinden.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Have I Been Pwned, PowerShell]
tags: [have i been pwned, datalek, k-anonimiteit, credential stuffing, wachtwoordcontrole]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: Have I Been Pwned | https://haveibeenpwned.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Hergebruikte wachtwoorden uit datalekken worden geautomatiseerd op andere diensten geprobeerd. Have I Been Pwned (HIBP) laat zien welke adressen in bekende lekken staan en of een wachtwoord eerder is buitgemaakt.

## Domeinmonitoring

1. Ga op haveibeenpwned.com naar het dashboard met domeinbeheer.
2. Voeg je domein toe en bewijs het eigendom, bijvoorbeeld met een DNS TXT-record.
3. Bekijk de getroffen adressen en de lekken. Afhankelijk van de omvang van het domein is een betaald abonnement nodig.
4. Meld je aan voor meldingen bij nieuwe lekken.

## Opvolging bij een treffer

| Situatie | Actie |
| --- | --- |
| Lek bevat wachtwoorden | Wachtwoord wijzigen, sessies intrekken, MFA controleren |
| Alleen e-mailadres | Waarschuwen voor gerichte phishing |
| Uitdienst of onbekend account | Uitschakelen of controleren |

## Wachtwoord controleren met k-anonimiteit

Je computer berekent de SHA-1-hash en stuurt alleen de eerste vijf tekens. De dienst geeft alle bijpassende restanten terug; het vergelijken gebeurt lokaal.

```powershell
$veilig = Read-Host 'Te controleren wachtwoord' -AsSecureString
$tekst = [System.Net.NetworkCredential]::new('', $veilig).Password
$sha1 = [System.Security.Cryptography.SHA1]::Create()
$bytes = $sha1.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($tekst))
$hash = -join ($bytes | ForEach-Object { $_.ToString('X2') })

$lijst = Invoke-RestMethod "https://api.pwnedpasswords.com/range/$($hash.Substring(0,5))"
$treffer = $lijst -split "`r?`n" |
    Where-Object { $_.StartsWith($hash.Substring(5) + ':') }
if ($treffer) { "Gevonden, aantal: $($treffer.Split(':')[1])" } else { 'Niet gevonden' }
Remove-Variable tekst, veilig
```

Voor Active Directory en Entra ID kun je zwakke wachtwoorden ook bij het wijzigen weren met Microsoft Entra Password Protection.

## Veelvoorkomende fouten

- Wachtwoorden van gebruikers opvragen om ze te testen. Doe dat nooit.
- *Niet gevonden* lezen als *sterk wachtwoord*.
- De lijst met getroffen adressen breed delen; het zijn persoonsgegevens.

## Controle achteraf

1. Het domein staat als geverifieerd in het dashboard.
2. Elke treffer heeft een actie en een status.
3. Getroffen accounts hebben een nieuw, uniek wachtwoord en MFA.

---
id: gedeelde-generieke-accounts-beheersen
title: Gedeelde en generieke accounts uitfaseren of beheersen
category: security
subcategory: identiteit en toegang
description: Waarom gedeelde accounts herleidbaarheid kosten en hoe je ze vervangt of met extra maatregelen beheert.
kind: procedure
platform: Windows en Microsoft 365
difficulty: gemiddeld
tech: [Active Directory, Microsoft 365]
tags: [gedeeld account, generiek account, herleidbaarheid, gmsa, wachtwoordkluis]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: NCSC | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij accounts als `balie`, `stagiair` of `beheer` weet het logboek niet wie er handelde. Het wachtwoord gaat rond, blijft na vertrek bekend en MFA is lastig te koppelen. Het doel is dat elke handeling terug te voeren is op één persoon of dienst.

## Inventariseren

```powershell
Get-ADUser -Filter 'Enabled -eq $true' -Properties Description, LastLogonDate, PasswordLastSet |
    Where-Object { $_.SamAccountName -match 'admin|balie|stage|test|algemeen|scan' } |
    Select-Object SamAccountName, Description, LastLogonDate, PasswordLastSet
```

De naamfilter vindt niet alles. Vraag ook per afdeling na en kijk in aanmeldlogs naar accounts die op veel computers tegelijk actief zijn.

## Vervangen

| Huidig gebruik | Beter alternatief |
| --- | --- |
| Gezamenlijke mail | Shared mailbox met rechten per persoon |
| Gedeelde beheerder | Persoonlijk beheeraccount per beheerder |
| Lokale administrator | Windows LAPS |
| Dienst of geplande taak | gMSA of managed identity |
| Balie- of magazijn-pc | Persoonlijke aanmelding met snelle gebruikerswissel of smartcard |

Schakel bij een shared mailbox het onderliggende account uit voor aanmelden:

```powershell
Connect-MgGraph -Scopes "User.ReadWrite.All"
Update-MgUser -UserId "<adres>" -AccountEnabled:$false
```

## Beheersen wat niet kan verdwijnen

Sommige apparaten en oude applicaties kennen maar één account. Leg dan vast:

1. Een eigenaar en een lijst van bevoegde gebruikers.
2. Het wachtwoord in een kluis met uitgifte en logging per persoon.
3. Wijzigen na elk gebruik, of minstens bij elk vertrek.
4. Aanmelden beperken tot specifieke computers of netwerken.
5. Zo min mogelijk rechten.
6. Een einddatum waarop de uitzondering opnieuw wordt beoordeeld.

## Veelvoorkomende fouten

- Het account direct uitschakelen zonder te weten welke taak erop draait.
- Een kluis invoeren, maar het wachtwoord nooit wijzigen na uitgifte.
- Een uitzondering zonder einddatum.

## Controle achteraf

1. Voor een testhandeling kun je aanwijzen welke persoon die deed.
2. Een vertrokken medewerker heeft geen bruikbaar wachtwoord meer.
3. Elk resterend gedeeld account staat in het register met eigenaar.

---
id: microsoft-secure-score-verbeteren
title: Microsoft Secure Score lezen en verbeteracties prioriteren
category: security
subcategory: cloud en Microsoft 365
description: Wat de score meet, hoe je aanbevelingen op impact beoordeelt en hoe je bewust risico's accepteert.
kind: procedure
platform: Microsoft 365
difficulty: gemiddeld
tech: [Microsoft 365, Microsoft Defender, Microsoft Graph]
tags: [secure score, verbeteracties, prioriteren, risicoacceptatie, microsoft 365]
wp: [P2-K2-W2]
status: general
source: Microsoft Learn - Microsoft Secure Score | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Secure Score in het Microsoft Defender-portaal (security.microsoft.com) toont hoeveel van de aanbevolen beveiligingsmaatregelen je hebt ingericht. Het is een meetlat voor configuratie, geen bewijs dat je veilig bent. Welke aanbevelingen je ziet, hangt af van je producten en licenties.

## De score lezen

- Behaalde punten tegenover het maximum, als percentage.
- Verdeling over categorieën zoals identiteit, apparaten, apps en data.
- Per aanbeveling: punten, gebruikersimpact, implementatie-inspanning en status.
- De geschiedenis: waarom steeg of daalde de score?

## Prioriteren

| Vraag | Gewicht |
| --- | --- |
| Welke aanval voorkomt dit bij ons? | Hoogste |
| Raakt het beheerders of toegang vanaf internet? | Hoog |
| Hoeveel hinder krijgen gebruikers? | Bepaalt de uitrolwijze |
| Hoeveel werk en welke afhankelijkheden? | Bepaalt de planning |
| Hoeveel punten levert het op? | Laagste |

Maatregelen zoals MFA voor beheerders en het blokkeren van legacy-authenticatie horen meestal vooraan.

## Status vastleggen

| Status | Wanneer |
| --- | --- |
| Planned | Er is een eigenaar en datum |
| Risk accepted | Bewust niet uitvoeren; levert geen punten op |
| Resolved through third party | Gedekt door een ander product |
| Resolved through alternate mitigation | Gedekt door een eigen maatregel |

Noteer bij een geaccepteerd risico de reden, wie besloot en wanneer je het opnieuw bekijkt. Het besluit hoort bij iemand met mandaat, niet bij de uitvoerende beheerder.

## Verloop opvragen

```powershell
Connect-MgGraph -Scopes "SecurityEvents.Read.All"
Get-MgSecuritySecureScore -Top 30 |
    Select-Object CreatedDateTime, CurrentScore, MaxScore
```

## Veelvoorkomende fouten

- Sturen op een percentage in plaats van op risico.
- Maatregelen zonder test op alle gebruikers tegelijk aanzetten.
- Derde partij aanvinken zonder te controleren dat die de maatregel echt afdwingt.
- Een daling negeren; mogelijk is een instelling teruggezet of een aanbeveling toegevoegd.

## Controle achteraf

1. Elke gekozen actie heeft eigenaar, datum en testplan.
2. De instelling werkt aantoonbaar; de score kan vertraagd bijwerken.
3. Geaccepteerde risico's staan met herzieningsdatum geregistreerd.

---
id: legacy-authenticatie-blokkeren-m365
title: Legacy-authenticatie opsporen en blokkeren in Microsoft 365
category: security
subcategory: cloud en Microsoft 365
description: Oude protocollen zonder MFA-ondersteuning vinden in de aanmeldlogs en ze gecontroleerd uitschakelen.
kind: procedure
platform: Microsoft 365 en Microsoft Entra ID
difficulty: gemiddeld
tech: [Microsoft Entra ID, Exchange Online, KQL]
tags: [legacy authentication, basic auth, smtp auth, conditional access, mfa]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: Microsoft Learn - Block legacy authentication | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Protocollen met alleen gebruikersnaam en wachtwoord kunnen geen MFA vragen en zijn daarom een doelwit voor password spraying. Exchange Online heeft basisverificatie voor de meeste protocollen al uitgeschakeld; SMTP AUTH is de belangrijkste uitzondering. Controleer de actuele planning van Microsoft.

## Opsporen

Open in het Entra-beheercentrum de aanmeldlogs, voeg het filter *Client app* toe en kies de legacy-clients, zoals Authenticated SMTP, IMAP4, POP3, Exchange ActiveSync en Other clients. Bekijk ook de niet-interactieve aanmeldingen.

Stuur je de logs naar Log Analytics, dan kan het met KQL:

```kql
union SigninLogs, AADNonInteractiveUserSignInLogs
| where TimeGenerated > ago(30d)
| where ClientAppUsed !in ("Browser", "Mobile Apps and Desktop clients", "")
| summarize Aantal = count(), Geslaagd = countif(ResultType == "0")
    by UserPrincipalName, ClientAppUsed, AppDisplayName
| order by Geslaagd desc
```

Typische bronnen zijn multifunctionals die scans mailen, monitoringtools, scripts en oude mailclients.

## Blokkeren

1. Vervang per bron: moderne client, OAuth, Microsoft Graph of een mailrelay.
2. Maak een Conditional Access-beleid: alle gebruikers (noodaccounts uitgesloten), alle resources, voorwaarde *Client apps* met *Exchange ActiveSync clients* en *Other clients*, toegang blokkeren.
3. Zet het eerst op *Report-only* en beoordeel de resultaten.
4. Zet het daarna aan.

Zonder Conditional Access-licentie blokkeren security defaults legacy-authenticatie ook.

SMTP AUTH kun je daarnaast tenantbreed uitzetten:

```powershell
Connect-ExchangeOnline
Set-TransportConfig -SmtpClientAuthenticationDisabled $true
```

Een instelling per mailbox gaat voor op de tenantinstelling. Zoek daarom mailboxen waar SMTP AUTH nog expliciet is toegestaan:

```powershell
Get-CASMailbox -ResultSize Unlimited |
    Where-Object { $_.SmtpClientAuthenticationDisabled -eq $false }
```

Maak alleen voor een gedocumenteerde uitzondering een mailbox weer geschikt met `Set-CASMailbox -Identity "<mailbox>" -SmtpClientAuthenticationDisabled $false`.

## Veelvoorkomende fouten

- Een te korte meetperiode, waardoor maand- of kwartaalprocessen ontbreken.
- Denken dat blokkeren gelekte wachtwoorden oplost; Conditional Access beoordeelt pas na de wachtwoordcontrole.
- Uitzonderingen zonder einddatum.

## Controle achteraf

1. Een testaanmelding met een legacy-client mislukt.
2. De query toont geen nieuwe geslaagde legacy-aanmeldingen, behalve gedocumenteerde uitzonderingen.
3. Scannen en monitoringmail werken nog.

---
id: biometrische-authenticatie-far-frr
title: Biometrische authenticatie: FAR, FRR en privacy-afwegingen
category: security
subcategory: identiteit en toegang
description: Hoe vingerafdruk- en gezichtsherkenning werken, wat foutpercentages betekenen en welke AVG-regels gelden.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Biometrie, Windows Hello]
tags: [biometrie, far, frr, avg, liveness detectie]
wp: [B1-K1-W2, P2-K2-W2]
status: general
source: Autoriteit Persoonsgegevens | https://www.autoriteitpersoonsgegevens.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het kiezen of uitleggen van biometrie moet je weten hoe betrouwbaar de herkenning is en wat je met de gegevens mag. Biometrie vergelijkt op waarschijnlijkheid van gelijkenis; het is geen exacte controle zoals bij een wachtwoord.

## Hoe het werkt

1. Registratie: de sensor meet een vinger of gezicht en maakt er een sjabloon met kenmerken van.
2. Verificatie: een nieuwe meting wordt met het sjabloon vergeleken.
3. Beslissing: ligt de gelijkenisscore boven de drempel, dan volgt toegang.

Bij Windows Hello blijft het sjabloon lokaal op het apparaat; de biometrie ontgrendelt daar een cryptografische sleutel.

## Foutpercentages

| Maat | Betekenis | Gevolg |
| --- | --- | --- |
| FAR (False Acceptance Rate) | Onbevoegde wordt geaccepteerd | Beveiligingsrisico |
| FRR (False Rejection Rate) | Bevoegde wordt geweigerd | Hinder en helpdeskmeldingen |
| EER (Equal Error Rate) | Punt waarop FAR en FRR gelijk zijn | Vergelijkingsmaat |

Een strengere drempel verlaagt de FAR en verhoogt de FRR. Voorbeeld: bij een FAR van 0,01% wordt gemiddeld 1 op de 10.000 vreemde pogingen geaccepteerd. Beperk daarom het aantal pogingen en zorg voor terugval op een pincode.

FAR zegt niets over nabootsing met een foto, masker of namaakvinger. Daarvoor is detectie van presentatie-aanvallen (liveness) nodig; de norm ISO/IEC 30107 behandelt dit onderwerp.

## Privacy en AVG

- Biometrische gegevens voor unieke identificatie zijn bijzondere persoonsgegevens (artikel 9 AVG): verwerken is verboden, tenzij een uitzondering geldt.
- De Nederlandse Uitvoeringswet AVG staat gebruik toe als het noodzakelijk is voor authenticatie of beveiliging. Die noodzaak moet je onderbouwen.
- Toestemming van werknemers is door de gezagsverhouding zelden vrij genoeg. Bied een alternatief.
- Beoordeel of een DPIA verplicht is en betrek de functionaris gegevensbescherming.

## Afwegen

| Voorkeur | Reden |
| --- | --- |
| Sjabloon op eigen apparaat | Geen centrale database die kan lekken |
| Combinatie met bezit (apparaat of token) | Gezichten en vingerafdrukken zijn niet geheim |
| Alternatief beschikbaar | Niet iedereen kan de sensor gebruiken |

Een gelekt wachtwoord wijzig je; een vingerafdruk niet.

## Controle achteraf

1. Je kunt uitleggen welke drempel en terugvalmethode gelden.
2. Noodzaak, risicobeoordeling en bewaartermijn zijn vastgelegd.
3. Het sjabloon wordt verwijderd bij uitdienst of inname van het apparaat.
