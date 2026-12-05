---
id: servicedesk-netwerkschijf-rood-kruis-niet-opnieuw-verbinden
title: Netwerkschijf toont rood kruis en verbindt niet opnieuw
category: servicedesk
subcategory: Werkplekondersteuning
description: Analyseert en verhelpt netwerkschijven in Windows Verkenner die een rood kruis tonen en na aanmelden niet automatisch opnieuw verbinden.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows, SMB, Group Policy, Active Directory]
tags: [netwerkschijf, rood kruis, mapped drive, SMB, GPO, net use, offline, verbinding, verkenner, logon, servicedesk, troubleshooting]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [aanmelden-domeinverbinding-diagnosepad, dns-werkt-niet-diagnosepad, servicedesk-kloktijd-fout-kerberos-certificaat-gevolgen, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Learn - Mapped network drive may fail to reconnect in Windows | https://learn.microsoft.com/en-us/troubleshoot/windows-client/networking/mapped-network-drive-fail-reconnect | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze handleiding wanneer een gebruiker na het opstarten of ontgrendelen een rood kruis ziet bij een gekoppelde netwerkschijf (bijvoorbeeld `H:` of `S:`) en de schijf niet vanzelf opnieuw verbindt. Je stelt snel vast of het om een timingprobleem bij het aanmelden, verlopen inloggegevens of een netwerk- of GPO-probleem gaat.

## Oorzaken en diagnose-overzicht

Een rood kruis in Verkenner betekent meestal dat de SMB-sessie niet actief is of dat Windows bij het aanmelden de fileserver nog niet kon bereiken. Controleer eerst of handmatig openen wel werkt en bepaal daarna de onderliggende oorzaak.

| Symptoom | Waarschijnlijke oorzaak | Directe controle | Oplossingsrichting |
| :--- | :--- | :--- | :--- |
| Schijf werkt wel na dubbelklikken | Netwerk was nog niet gereed bij aanmelden of SMB idle timeout | `net use` toont status `Disconnected` | GPO `Always wait for the network` of Snel opstarten uitschakelen |
| Vraagt om wachtwoord of meldt `Access Denied` | Verouderde inloggegevens in Referentiebeheer of gewijzigd wachtwoord | `cmdkey /list` controleren | Oude referenties verwijderen en opnieuw aanmelden |
| Fout `Network path was not found` | VPN nog niet actief, DNS-fout of server onbereikbaar | `Test-NetConnection` op poort `445` | VPN starten, DNS-omzetting en netwerkverbinding herstellen |
| Schijf ontbreekt volledig na herstart | GPO Drive Maps niet toegepast of niet als persistent gekoppeld | `gpresult /r` uitvoeren | GPO opnieuw laden met `gpupdate /force` en herstarten |

## Diagnosestappen en commando's

Controleer eerst de status van gekoppelde schijven, opgeslagen referenties en de bereikbaarheid van de SMB-poort (`445`) op de fileserver.

```powershell safe
# Huidige schijfkoppelingen en SMB-status bekijken
net use
Get-SmbMapping | Format-Table LocalPath, RemotePath, Status

# Bereikbaarheid van de fileserver op SMB-poort 445 testen
Test-NetConnection -ComputerName SRV-01.contoso.local -Port 445

# Opgeslagen Windows-referenties controleren
cmdkey /list
```

Als een oude koppeling of verouderde referentie dwarszit, ruim je die op en koppel je de schijf opnieuw of werk je het groepsbeleid bij.

```powershell change
# Vastgelopen koppeling verwijderen en opnieuw persistent aanmaken
net use S: /delete /y
net use S: \\SRV-01.contoso.local\Afdelingen /persistent:yes

# Eventueel oude referentie voor de fileserver verwijderen
cmdkey /delete:SRV-01.contoso.local

# Groepsbeleid verversen voor GPO-gekoppelde schijven
gpupdate /force
```

> [!VERIFIEER] Bij thuiswerkers met een VPN die pas na Windows-aanmelding start, kan een GPO-netwerkschijf tijdens logon de fileserver niet bereiken. Controleer per organisatie of Always On VPN, een vertraagde taak of SharePoint/OneDrive-synchronisatie de standaard is.

## Voorbeeld

Hieronder zie je een diagnose op werkstation `WS-014` waarbij schijf `S:` als `Unavailable` staat vermeld na een herstart zonder actieve VPN, en daarna hersteld wordt.

```text output
PS C:\Users\m.bakker> net use
New connections will be remembered.

Status       Local     Remote                                    Network
-------------------------------------------------------------------------------
Unavailable  S:        \\SRV-01.contoso.local\Afdelingen         Microsoft Windows Network
The command completed successfully.

PS C:\Users\m.bakker> Test-NetConnection -ComputerName SRV-01.contoso.local -Port 445
ComputerName     : SRV-01.contoso.local
RemoteAddress    : 10.20.10.5
RemotePort       : 445
TcpTestSucceeded : True

PS C:\Users\m.bakker> net use S: /delete /y
S: was deleted successfully.

PS C:\Users\m.bakker> net use S: \\SRV-01.contoso.local\Afdelingen /persistent:yes
The command completed successfully.
```

## Veelvoorkomende fouten

- Alleen op het rode kruis letten zonder te testen of dubbelklikken de verbinding al herstelt; na 15 minuten inactiviteit verbreekt Windows de SMB-sessie standaard (`autodisconnect`) zonder dat er een storing is.
- De schijf koppelen op IP-adres (`\\10.20.10.5\Afdelingen`) in plaats van op FQDN (`\\SRV-01.contoso.local\Afdelingen`), waardoor Kerberos-authenticatie mislukt en het probleem terugkomt.
- Vergeten om in Windows Referentiebeheer oude opgeslagen wachtwoorden te wissen na een wachtwoordwijziging van de gebruiker.
- Een handmatige koppeling maken terwijl de schijf via Group Policy (`Replace` of `Update`) wordt uitgerold, waardoor bij de volgende herstart de oude situatie terugkeert.

## Controle achteraf

Test of de schijf direct toegankelijk is en laat de gebruiker bij voorkeur een keer afmelden en opnieuw aanmelden om te verifiëren dat de koppeling zonder rood kruis terugkomt.

```powershell safe
# Controleren of de schijf status OK heeft en leesbaar is
Get-SmbMapping -LocalPath "S:" | Select-Object LocalPath, RemotePath, Status
Test-Path "S:\"
```
---
id: servicedesk-kloktijd-fout-kerberos-certificaat-gevolgen
title: Kloktijd afwijking en gevolgen voor Kerberos en certificaten
category: servicedesk
subcategory: Authenticatie & Beveiliging
description: Legt uit hoe een afwijkende systeemtijd Kerberos-aanmeldingen, TLS-certificaten en MFA verstoort en hoe je tijdssynchronisatie herstelt.
kind: troubleshooting
platform: Windows Server 2022/2025 / Windows 11
difficulty: gemiddeld
tech: [Kerberos, NTP, Active Directory, TLS]
tags: [kloktijd, tijdssynchronisatie, Kerberos, clock skew, w32tm, NTP, certificaat, TLS, aanmelden, PDC Emulator, tijdsverschil, servicedesk]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [aanmelden-domeinverbinding-diagnosepad, servicedesk-netwerkschijf-rood-kruis-niet-opnieuw-verbinden, dns-werkt-niet-diagnosepad, oplossing-documenteren-escaleren]
status: general
errorcodes: []
source: Microsoft Learn - Windows Time service tools and settings | https://learn.microsoft.com/en-us/windows-server/networking/windows-time-service/windows-time-service-tools-and-settings | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze handleiding bij onverklaarbare aanmeldproblemen in een Active Directory-domein, ongeldige HTTPS-certificaten of geweigerde MFA-codes. Een verkeerde systeemklok op een werkstation, server of domeincontroller veroorzaakt misleidende foutmeldingen die direct verdwijnen zodra de tijd weer klopt.

## Gevolgen van tijdafwijking

Authenticatietickets en digitale certificaten vertrouwen op een geldige tijdstempel om replay-aanvallen te voorkomen. Afhankelijk van hoe groot het verschil is, treden andere storingen op.

| Dienst of protocol | Maximale afwijking | Typische foutmelding of symptoom | Meest voorkomende oorzaak |
| :--- | :--- | :--- | :--- |
| MFA / TOTP-apps | Circa 30 tot 60 seconden | 6-cijferige inlogcode wordt steeds geweigerd | Telefoon staat niet op automatische netwerktijd |
| Active Directory Kerberos | Standaard 5 minuten | Aanmelden, RDP of SMB-share faalt (`clock skew too great`) | Werkstation synchroniseert niet met domeincontroller (`NT5DS`) |
| HTTPS / TLS-certificaten | Buiten geldigheidsdatum | Browser meldt `NET::ERR_CERT_DATE_INVALID` | Lege CMOS-batterij (datum terug naar fabriekswaarde) |
| Virtuele machines | Enkele minuten tot uren | Tijd loopt na elke herstart opnieuw scheef | VM-host en domein-NTP botsen op elkaar |

## Tijdssynchronisatie controleren en herstellen

Controleer op een Windows-client of -server altijd zowel de huidige tijd, de gebruikte tijdbron als het exacte verschil met de domeincontroller.

```powershell safe
# Huidige systeemtijd en tijdzone opvragen
Get-Date
Get-TimeZone

# Status en tijdbron van Windows Time (W32Time) bekijken
w32tm /query /status
w32tm /query /source

# Tijdverschil met de domeincontroller meten (3 metingen)
w32tm /stripchart /computer:DC-01.contoso.local /samples:3 /dataonly
```

Als de tijdbron op `Local CMOS Clock` staat of de afwijking te groot is voor een zachte correctie, forceer je een hersynchronisatie als beheerder.

```powershell change admin
# Windows Time-service controleren en starten
Start-Service w32time

# Domein-tijdssynchronisatie (NT5DS) afdwingen en direct synchroniseren
w32tm /config /syncfromflags:domhier /update
w32tm /resync /rediscover
```

> [!VERIFIEER] De standaard Kerberos-tolerantie van 5 minuten (`Maximum tolerance for computer clock synchronization`) kan per organisatie via Default Domain Policy zijn aangepast. Controleer bij virtuele servers altijd of Hyper-V of VMware Host Time Synchronization niet conflicteert met de Active Directory PDC Emulator.

## Voorbeeld

Op werkstation `SRV-01` mislukt toegang tot netwerkshares en meldt de browser certificaatfouten. Uit de meting blijkt een tijdsverschil van ruim 8 minuten ten opzichte van `DC-01.contoso.local` (`10.20.10.5`).

```text output
PS C:\Windows\system32> w32tm /query /source
Local CMOS Clock

PS C:\Windows\system32> w32tm /stripchart /computer:DC-01.contoso.local /samples:3 /dataonly
Tracking DC-01.contoso.local [10.20.10.5:123].
Collecting 3 samples.
11:34:12, +492.4182012s
11:34:14, +492.4190150s
11:34:16, +492.4178921s

PS C:\Windows\system32> w32tm /config /syncfromflags:domhier /update
The command completed successfully.

PS C:\Windows\system32> w32tm /resync /rediscover
Sending resync command to local computer
The command completed successfully.
```

## Veelvoorkomende fouten

- Alleen naar het uur kijken en de verkeerde datum, het verkeerde jaar of een foutieve tijdzone (`UTC` in plaats van `W. Europe Standard Time`) over het hoofd zien.
- Handmatig de klok op een werkstation goedzetten zonder de onderliggende oorzaak op te lossen, zoals een geblokkeerde UDP-poort `123` of een lege CMOS-batterij.
- Op een domeinlid een externe internet-NTP-server instellen in plaats van de domeinhierarchie (`domhier`), terwijl alleen de PDC Emulator extern hoort te synchroniseren.
- Vergeten dat bij een afwijking van meer dan enkele uren `w32tm /resync` soms weigert te corrigeren vanwege `MaxPosPhaseCorrection`, waardoor een eenmalige grove correctie nodig is.

## Controle achteraf

Verifieer dat de tijdbron weer op de domeincontroller staat en dat het gemeten tijdverschil onder enkele milliseconden blijft.

```powershell safe
# Bevestigen dat de tijdbron niet meer Local CMOS Clock is
w32tm /query /source
w32tm /stripchart /computer:DC-01.contoso.local /samples:2 /dataonly
```
---
id: servicedesk-toegang-verzoek-functiewijziging-mover-proces
title: Toegangsverzoek bij functiewijziging (Mover-proces)
category: servicedesk
subcategory: Toegangsbeheer
description: Beschrijft de veilige servicedeskprocedure voor het aanpassen en opschonen van rechten bij een interne functiewijziging zonder privilege creep.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Active Directory, RBAC, IAM, TOPdesk]
tags: [mover proces, functiewijziging, toegangsbeheer, IAM, RBAC, least privilege, privilege creep, rechten intrekken, autorisatie, JML, servicedesk, TOPdesk]
wp: [B1-K1-W1, B1-K2-W2, B1-K3-W1]
related: [itil-incident-probleem-wijziging, topdesk-meldingen-registreren-eerste-tweedelijn, topdesk-sla-statussen-doorlooptijd-bewaken, servicedesk-kennissessie-collega-overdracht-best-practices]
status: practice
errorcodes: []
source: NIST SP 800-53 - Access Enforcement and Account Management | https://csrc.nist.gov/publications/detail/sp/800-53/rev-5/final | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer een medewerker intern van afdeling of functie verandert (het Mover-proces binnen Joiner-Mover-Leaver). Het doel is om tijdig de nieuwe toegangsrechten toe te kennen en tegelijkertijd overbodige oude rechten in te trekken, zodat het principe van least privilege behouden blijft.

## Processtappen bij een functiewijziging

Een functiewijziging is een wijzigingsverzoek (Service Request) waarvoor altijd aantoonbare goedkeuring nodig is. Door oude en nieuwe rechten naast elkaar te leggen voorkom je dat medewerkers jarenlang toegang houden tot vertrouwelijke mappen van vorige afdelingen (privilege creep).

| Fase | Actie door servicedesk | Vereiste input | Resultaat |
| :--- | :--- | :--- | :--- |
| 1. Intake | Verzoek registreren als wijziging met ingangsdatum | Medewerker, oude functie, nieuwe functie, datum | Compleet ticket in TOPdesk |
| 2. Inventarisatie | Huidige groepen, mailboxen en applicatierollen uitlezen | Bestaand account en rolmatrix (RBAC) | Lijst met toe te voegen en in te trekken rechten |
| 3. Autorisatie | Schriftelijke akkoorden vastleggen in het ticket | Goedkeuring nieuwe manager en data-eigenaar | Aantoonbare toestemming voor audit |
| 4. Uitvoering | Nieuwe groepen toevoegen en oude rechten verwijderen | Uitvoering op de afgesproken ingangsdatum | Bijgewerkte AD/M365-rechten |
| 5. Nazorg | Overdrachtsperiode bewaken en eindcontrole uitvoeren | Terugkoppeling van gebruiker | Oude rechten definitief ingetrokken |

## Inventarisatie en sjabloon voor goedkeuring

Gebruik onderstaande PowerShell-commando's om de huidige Active Directory-groepen van een medewerker te vergelijken met een referentie-account uit het nieuwe team.

```powershell safe
# Huidige groepslidmaatschappen van de medewerker opvragen
$oud = (Get-ADPrincipalGroupMembership -Identity "j.devries").Name | Sort-Object

# Groepslidmaatschappen van een referentiecollega in de nieuwe functie opvragen
$nieuw = (Get-ADPrincipalGroupMembership -Identity "s.jansen").Name | Sort-Object

# Verschillen overzichtelijk tonen (<= verwijderen, => toevoegen)
Compare-Object -ReferenceObject $oud -DifferenceObject $nieuw
```

Gebruik dit sjabloon in het ticket om de wijziging en de ingangsdatum schriftelijk te laten accorderen:

```text safe
Aanvraag: Functiewijziging (Mover-proces)
Medewerker: [Naam en gebruikersnaam]
Ingangsdatum nieuwe functie: [DD-MM-JJJJ]
Einddatum overdrachtsperiode oude rechten: [DD-MM-JJJJ]

Toe te voegen rechten (nieuwe functie):
- AD-groepen / mappen: [...]
- Gedeelde mailboxen / applicaties: [...]

In te trekken rechten (oude functie):
- AD-groepen / mappen: [...]
- Gedeelde mailboxen / applicaties: [...]

Akkoord nieuwe manager: [Naam + datum]
Akkoord oude manager / data-eigenaar: [Naam + datum]
```

> [!VERIFIEER] Bij organisaties met een geautomatiseerde HR-koppeling (IAM-systeem) worden standaard rolgroepen automatisch aangepast op basis van de functietitel in het HR-systeem. Controleer altijd welke rechten handmatig door de servicedesk worden beheerd en welke automatisch meeveranderen.

## Voorbeeld

Uitvoer op beheerwerkstation `SRV-01` binnen `contoso.local` voor medewerker `j.devries` die van Verkoop naar Financiën overstapt:

```text output
PS C:\Admin> Compare-Object -ReferenceObject $oud -DifferenceObject $nieuw

InputObject                   SideIndicator
-----------                   -------------
GRP-Financien-Boekhouding     =>
GRP-Share-Financien-RW        =>
GRP-Verkoop-CRM               <=
GRP-Share-Verkoop-RW          <=
```

## Veelvoorkomende fouten

- Alleen de nieuwe rechten toekennen en vergeten de oude groepen te verwijderen, waardoor privilege creep ontstaat en privacy- of auditregels worden overtreden.
- Groepen klakkeloos kopieren van een collega met een hogere functie (zoals een teamleider), waardoor de medewerker te veel rechten krijgt.
- Een functiewijziging uitvoeren op basis van een mondeling verzoek van de medewerker zelf zonder vastgelegd akkoord van de manager.
- Niet-AD-rechten vergeten, zoals gedeelde mailboxen, VPN-profielen, cloudapplicaties of toegangsrechten op de fysieke toegangspas.

## Controle achteraf

Controleer na uitvoering het definitieve groepsoverzicht en laat de gebruiker zich opnieuw aanmelden zodat het nieuwe Kerberos-token actief wordt.

```powershell safe
# Definitieve groepen na wijziging vastleggen voor het ticket
Get-ADPrincipalGroupMembership -Identity "j.devries" | Select-Object Name | Sort-Object Name
```
---
id: servicedesk-storing-melden-bij-isp-provider-checklist
title: Checklist voor het melden van een storing bij de ISP of provider
category: servicedesk
subcategory: Netwerk & Escalatie
description: Biedt een gestructureerde checklist en meldsjabloon om een internet- of WAN-storing volledig en zonder vertraging bij een ISP te escaleren.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [ISP, WAN, DNS, ICMP]
tags: [ISP, provider, storing melden, escalatie, WAN, internetstoring, circuit ID, traceroute, checklist, SLA, lijnstoring, servicedesk]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [geen-internet-diagnosepad, dns-werkt-niet-diagnosepad, sla-kpi-afspraken, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: ITIL 4 - Supplier Management and Incident Escalation | https://www.axelos.com/certifications/itil-service-management | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze checklist voordat je een internet- of WAN-storing meldt bij een externe provider (ISP of glasvezelleverancier). Door eerst je eigen infrastructuur uit te sluiten en alle gevraagde lijngegevens paraat te hebben, voorkom je onnodige terugbelrondes en start de SLA-oplostijd direct.

## Voorcontrole en vereiste gegevens

Een provider-NOC vraagt altijd eerst of de interne firewall, stroomvoorziening en bekabeling op de locatie in orde zijn. Verzamel deze gegevens vooraf uit de CMDB of netwerkdocumentatie.

| Onderdeel | Wat controleer of verzamel je | Waar vind je dit | Waarom de ISP dit vraagt |
| :--- | :--- | :--- | :--- |
| Contract- en lijngegevens | Klantnummer, circuit-ID / lijnnummer en locatieadres | CMDB of leverancierscontract | Unieke identificatie van de aansluiting |
| Fysieke status (laag 1) | Voeding en LED-status op NTU/ONT en WAN-poort router | Fysieke inspectie of contactpersoon op locatie | Uitsluiten van stroomuitval of losse patchkabel |
| IP- en failoverstatus | Vast WAN-IP, default gateway en status van 4G/5G-backup | Firewall-dashboard of routerconfiguratie | Zicht op impact en routering vanaf de provider |
| Meetresultaten | Ping naar gateway en extern IP, plus DNS-test en tijdstip | Diagnosescript vanaf intern beheerstation | Bewijs dat het geen lokaal DNS- of LAN-probleem is |

## Diagnosetests en meldsjabloon

Voer vanaf een server of werkstation op de getroffen locatie eerst een korte basistest uit om intern netwerk, DNS en externe routering van elkaar te scheiden.

```powershell safe
# 1. Interne gateway testen (vervang door eigen LAN-gateway)
Test-NetConnection -ComputerName 10.20.10.1

# 2. Extern IP testen (sluit DNS uit)
Test-NetConnection -ComputerName 1.1.1.1

# 3. Route naar buiten vastleggen (eerste hops tonen waar verkeer stopt)
tracert -d -h 6 1.1.1.1

# 4. Externe DNS-omzetting testen
Resolve-DnsName -Name www.rijksoverheid.nl -Server 1.1.1.1
```

Gebruik dit ingevulde sjabloon bij telefonische melding of in het storingsportaal van de ISP:

```text safe
Onderwerp: WAN-storing locatie [Locatienaam] - Circuit [Circuit-ID]

Klantnaam / klantnummer: [Bedrijfsnaam / K123456]
Circuit-ID / lijnnummer: [GLAS-NL-004821]
Locatieadres: [Straatnaam 10, 1234 AB Plaats]
Vast WAN-IP-adres: [198.51.100.14/30]

Starttijd storing: [DD-MM-JJJJ HH:MM]
Impact: [Volledige uitval hoofdverbinding; 4G-failover wel/niet actief]
Fysieke controle NTU/modem: [Stroom aanwezig; LOS-LED brandt rood / WAN-link down]
Uitgevoerde tests: [LAN werkt; ping naar gateway 198.51.100.13 geeft 100% packet loss]
Contactpersoon op locatie: [Naam, telefoonnummer, bereikbaarheidstijden]
Ons intern ticketnummer: [M2612-0042]
```

> [!VERIFIEER] Controleer vooraf in het contract of storingen buiten kantooruren via een apart 24/7-storingsnummer gemeld moeten worden en welke responstijd (SLA) bij het lijnprofiel hoort.

## Voorbeeld

Meetresultaat vanaf beheerstation `SRV-01` (`10.20.10.5`) in `contoso.local` tijdens een glasvezelbreuk buiten het pand: interne gateway reageert, maar verkeer stopt direct na de eigen firewall.

```text output
PS C:\Admin> Test-NetConnection -ComputerName 10.20.10.1
ComputerName     : 10.20.10.1
RemoteAddress    : 10.20.10.1
PingSucceeded    : True

PS C:\Admin> tracert -d -h 4 1.1.1.1
Tracing route to 1.1.1.1 over a maximum of 4 hops
  1     1 ms     1 ms     1 ms  10.20.10.1
  2     *        *        *     Request timed out.
  3     *        *        *     Request timed out.
  4     *        *        *     Request timed out.
Trace complete.
```

## Veelvoorkomende fouten

- Bellen naar de ISP zonder circuit-ID of klantnummer bij de hand, waardoor de melding niet direct door het NOC in behandeling wordt genomen.
- Vergeten om het externe ticketnummer van de ISP, de naam van de behandelaar en het afgesproken terugbelmoment in het eigen TOPdesk-ticket vast te leggen.
- Geen onderscheid maken tussen een DNS-storing (ping op IP werkt wel) en een echte WAN-lijnstoring (ook IP-verkeer faalt).
- De NTU/ONT of firewall niet fysiek controleren op stroomuitval of geplande onderhoudswerkzaamheden in de meter- of serverkast.

## Controle achteraf

Zodra de ISP meldt dat de verbinding is hersteld, controleer je of het verkeer weer via de primaire WAN-lijn loopt (en niet nog op failover) en sluit je het incident pas na bevestiging.

```powershell safe
# Controleren of externe connectiviteit en DNS weer normaal werken
Test-NetConnection -ComputerName 1.1.1.1 -Port 443
Resolve-DnsName -Name www.rijksoverheid.nl
```
---
id: servicedesk-kennissessie-collega-overdracht-best-practices
title: Kennissessie en collega-overdracht op de servicedesk
category: servicedesk
subcategory: Kennisbeheer
description: Beschrijft een praktische aanpak voor korte kennissessies en gestructureerde collega-overdrachten zodat kennis aantoonbaar in het team geborgd blijft.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [Kennisbeheer, ITIL, TOPdesk, Documentatie]
tags: [kennissessie, overdracht, kennisdeling, onboarding, servicedesk, KCS, documentatie, draaiboek, presentatie, collega, best practices, KB]
wp: [B1-K1-W3, B1-K3-W1, B1-K3-W2]
related: [kennisartikel-schrijven-kb, oplossing-documenteren-escaleren, topdesk-meldingen-registreren-eerste-tweedelijn, servicedesk-toegang-verzoek-functiewijziging-mover-proces]
status: practice
errorcodes: []
source: Consortium for Service Innovation - KCS v6 Practices Guide | https://library.serviceinnovation.org/KCS/KCS_v6/KCS_v6_Practices_Guide | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze richtlijn wanneer je een korte kennissessie (15 tot 30 minuten) voor de servicedesk verzorgt of werkzaamheden en lopende tickets overdraagt aan een collega (bijvoorbeeld na een nieuwe uitrol, een groot incident of voor verlof). Een vaste structuur voorkomt dat cruciale kennis bij een enkele medewerker blijft hangen.

## Opbouw van een effectieve kennissessie

Een goede servicedesk-kennissessie is kort, taakgericht en gekoppeld aan een geschreven kennisartikel (KB). Gebruik onderstaande indeling als vaste leidraad.

| Onderdeel | Richtduur | Focus | Concreet resultaat |
| :--- | :--- | :--- | :--- |
| 1. Voorbereiding | Vooraf | Doelgroep bepalen, testomgeving klaarzetten, KB-concept schrijven | Werkende demo en conceptartikel |
| 2. Context en impact | 3-5 min | Wat verandert er voor gebruikers en welke meldingen verwachten we | Team herkent het incident direct |
| 3. Live demonstratie | 5-10 min | Diagnose en oplossing stap voor stap tonen in de echte tooling | Duidelijk handelingsperspectief |
| 4. Oefening en vragen | 5-10 min | Collega een stap laten uitvoeren en randgevallen bespreken | Fouten en onduidelijkheden komen boven |
| 5. Borging | 2-5 min | Link naar KB delen en afspreken wanneer tweede lijn wordt ingeschakeld | Kennis is terugvindbaar bij druk werk |

## Sjabloon voor collega-overdracht en sessieverslag

Leg zowel bij een kennissessie als bij een dienst- of vakantieoverdracht de kernpunten kort vast, zodat ook afwezige collega's kunnen aanhaken.

```text safe
Onderwerp: [Bijv. Overdracht nieuwe VPN-client / Dienstoverdracht week 49]
Datum en eigenaar: [DD-MM-JJJJ - Naam]
Doelgroep: [1e lijn / 2e lijn servicedesk]
Gekoppeld kennisartikel: [KB-nummer en titel]

1. Wat is gewijzigd of actueel:
- [Korte samenvatting in max. 3 zinnen]

2. Veelvoorkomende symptomen en eerste diagnose:
- [Symptoom] -> [Eerste controle of commando]

3. Escalatiegrens (wanneer doorzetten naar 2e lijn):
- [Duidelijke voorwaarde + welke gegevens meegeven]

4. Lopende tickets / aandachtspunten:
- [Ticketnummer] | [Status] | [Eerstvolgende actie + deadline]
```

> [!VERIFIEER] Stem binnen je eigen team af waar overdrachtsnotities worden bewaard (bijvoorbeeld TOPdesk Kennisbank, Teams-kanaal of interne wiki) en wie de eindredactie doet op nieuwe KB-artikelen volgens jullie KCS-werkwijze.

## Voorbeeld

Hieronder staat een compact overdrachtsverslag na een 20 minuten durende kennissessie over een nieuwe printserver `SRV-01` binnen `contoso.local` (`10.20.10.5`).

```text output
Onderwerp: Kennissessie migratie afdelingsprinters naar SRV-01.contoso.local
Datum en eigenaar: 2026-12-02 - L. Vermeer
Doelgroep: 1e lijn servicedesk
Gekoppeld kennisartikel: KB-0418 - Netwerkprinter opnieuw koppelen op SRV-01

1. Wat is gewijzigd of actueel:
- Alle Follow-Me wachtrijen verhuizen van de oude server naar SRV-01 (10.20.10.5).
- Gebruikers krijgen de nieuwe wachtrij via GPO na een keer opnieuw aanmelden.

2. Veelvoorkomende symptomen en eerste diagnose:
- Printer offline -> controleer via Get-Printer of de oude wachtrij nog standaard staat.
- Taak blijft hangen -> laat gebruiker opnieuw aanmelden en test een proefpagina.

3. Escalatiegrens (wanneer doorzetten naar 2e lijn):
- Als meerdere gebruikers op dezelfde verdieping niet kunnen printen -> escaleren met wachtrijnaam en tijdstip.

4. Lopende tickets / aandachtspunten:
- M2612-0108 | Wacht op gebruiker | Morgen 10:00 testen op afdeling Receptie.
```

## Veelvoorkomende fouten

- Te veel achtergrondtheorie uitleggen in een lange presentatie zonder live te laten zien welke stappen een eerstelijnsmedewerker echt moet uitvoeren.
- Een kennissessie geven zonder gekoppeld kennisartikel, waardoor nieuwe collega's of zieke teamleden de uitleg later niet kunnen terugvinden.
- Geen expliciete escalatiegrens benoemen, waardoor de eerste lijn te lang blijft zoeken of juist te vroeg meldingen doorzet.
- Bij een vakantie- of dienstoverdracht alleen ticketnummers noemen zonder de huidige status, verwachte terugbelafspraak en eerstvolgende actie te vermelden.

## Controle achteraf

Vraag na de sessie een collega om het proces eenmaal zelfstandig uit te voeren op basis van het kennisartikel. Verwerk opmerkingen direct in de KB en controleer of alle openstaande overdrachtstickets in TOPdesk op de juiste behandelaar of behandelaarsgroep staan.
