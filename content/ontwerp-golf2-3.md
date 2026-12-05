---
id: ontwerp-testomgeving-anonimiseren-testdata
title: Testomgeving ontwerpen en testdata anonimiseren
category: ontwerp
subcategory: OTAP en Privacy
description: Stappenplan en technieken om productiedata veilig te anonimiseren of pseudonimiseren voor gebruik in ontwikkel- en testomgevingen conform de AVG.
kind: procedure
platform: PostgreSQL / SQL Server / Linux
difficulty: gemiddeld
tech: [PostgreSQL, SQL Server, AVG, OTAP]
tags: [testdata, anonimiseren, pseudonimiseren, avg, gdpr, otap, masking, data-masking, testomgeving, privacy, sql, synthetische-data]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W1]
related: [otap-straat-ontwikkel-test-acceptatie-productie, avg-gdpr-privacy-voor-it-beheer, backup-herstelprocedure, technische-risicoanalyse]
status: practice
errorcodes: []
source: Autoriteit Persoonsgegevens - Anonimiseren en pseudonimiseren | https://www.autoriteitpersoonsgegevens.nl | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerp wanneer ontwikkelaars of testers realistische gegevens nodig hebben in een ontwikkel-, test- of acceptatieomgeving (OTA) zonder echte persoonsgegevens uit productie bloot te stellen. Onder de AVG mogen productiegegevens niet zonder rechtsgrond en passende beveiliging naar minder streng beveiligde testservers worden gekopieerd.

## Technieken voor veilige testdata

Kies de minst ingrijpende aanpak waarmee de functionele en prestatietesten nog betrouwbaar blijven. Synthetische data heeft de voorkeur; als een kopie uit productie noodzakelijk is, pas je onomkeerbare anonimisering toe in een geïsoleerde staging-omgeving voordat de data de testserver bereikt.

| Techniek | Omkeerbaar | AVG nog van toepassing | Geschikt voor |
| --- | --- | --- | --- |
| Synthetische data genereren | N.v.t. (fictief) | Nee | Ontwikkelomgeving (O) en geautomatiseerde unit-tests |
| Anonimiseren (overschrijven / generaliseren) | Nee | Nee (mits niet herleidbaar) | Test- (T) en acceptatieomgeving (A) met realistische volumes |
| Pseudonimiseren (sleutel of hashing met salt) | Ja (met sleutel) | Ja | Ketenintegratie waarbij records over meerdere tabellen moeten matchen |
| Subsetting (steekproef trekken) | Afhankelijk van masking | Ja zonder anonimisering | Beperken van opslagruimte en doorlooptijd van refreshes |

## Geautomatiseerde saneringspijplijn ontwerpen

Laat productie nooit rechtstreeks naar Test repliceren. Zet een aparte, afgeschermde staging-database (`SRV-STG-DB01`) tussen productie en test, herstel daar een recente back-up en voer automatisch een saneringsscript uit voordat de export naar `SRV-TST-DB01` gaat.

```sql change
-- Voorbeeld saneringsscript op staging-database (PostgreSQL)
BEGIN;

-- 1. Directe identificatoren onomkeerbaar vervangen
UPDATE klanten
SET voornaam   = 'Testgebruiker',
    achternaam = 'Klant_' || klant_id::text,
    email      = 'klant' || klant_id::text || '@voorbeeld.invalid',
    telefoon   = '060000' || lpad((klant_id % 10000)::text, 4, '0'),
    iban       = 'NL00BANK012345' || lpad((klant_id % 10000)::text, 4, '0');

-- 2. Geboortedatum generaliseren naar 1 januari van hetzelfde geboortejaar
UPDATE klanten
SET geboortedatum = make_date(EXTRACT(YEAR FROM geboortedatum)::int, 1, 1);

-- 3. Gevoelige tokens, sessies en vrije tekstvelden legen
TRUNCATE TABLE gebruikerssessies, api_tokens;
UPDATE supporttickets
SET omschrijving = 'Geanonimiseerde ticketomschrijving #' || ticket_id::text;

COMMIT;
```

> [!VERIFIEER] Controleer altijd of jouw DBMS (zoals PostgreSQL met de extensie `anon` of SQL Server met Dynamic Data Masking) extra masking-functies biedt. Let op: Dynamic Data Masking in SQL Server past de opgeslagen data zelf niet aan en is daarom niet voldoende als echte anonimisering bij een database-export.

## Voorbeeld

Hieronder zie je de loguitvoer van een geplande saneringsrun op `SRV-STG-DB01.contoso.local` (`10.20.10.15`) voordat de dump naar de testomgeving wordt gekopieerd.

```text output
[2026-12-02 02:10:04] Start staging-restore van prod_erp_20261202.dump op SRV-STG-DB01 (10.20.10.15)
[2026-12-02 02:12:41] Restore voltooid: 48 tabellen, 124.500 klantrecords
[2026-12-02 02:12:43] Uitvoeren anonimiseer_erp.sql...
BEGIN
UPDATE 124500
UPDATE 124500
TRUNCATE TABLE
UPDATE 38420
COMMIT
[2026-12-02 02:13:19] PII-controle geslaagd: 0 echte e-maildomeinen en 0 geldige BSN-patronen gevonden
[2026-12-02 02:14:02] Export gereed voor SRV-TST-DB01.contoso.local (10.20.30.15)
```

## Veelvoorkomende fouten

- **Vrije tekstvelden en bijlagen vergeten:** Notities, logtabellen en geüploade PDF-bestanden bevatten vaak namen, telefoonnummers of BSN's die een kolom-masking mist.
- **Unieke combinaties (indirecte herleidbaarheid):** Zelfs zonder naam kan een combinatie van postcode, geboortedatum en functie één specifieke medewerker uniek aanwijzen.
- **Echte e-mailadressen laten staan:** Een testscript of vergeten cronjob kan per ongeluk testfacturen of wachtwoordresets naar echte klanten versturen; gebruik altijd `.invalid` of een lokale mail-sink (zoals Mailpit).
- **Anonimiseren op de testserver zelf:** Als de ruwe productiedump eerst op de testserver landt, hebben testers en eventuele back-ups tijdelijk toegang tot echte persoonsgegevens.

## Controle achteraf

Controleer na elke saneringsrun automatisch met een verificatiequery dat er geen echte e-maildomeinen, productietokens of ongemaskeerde kolommen meer aanwezig zijn voordat de database wordt vrijgegeven.

```sql safe
-- Verifieer dat alle e-mailadressen het .invalid-domein gebruiken en sessies leeg zijn
SELECT COUNT(*) AS niet_gemaskeerde_emails
FROM klanten
WHERE email NOT LIKE '%@voorbeeld.invalid';

SELECT COUNT(*) AS resterende_sessies
FROM gebruikerssessies;
```
---
id: ontwerp-licentie-compliance-auditvoorbereiding
title: Licentie-compliance ontwerpen en voorbereiden op een software-audit
category: ontwerp
subcategory: Governance en Assetbeheer
description: Praktische aanpak voor Software Asset Management (SAM), licentieregistratie en het gestructureerd voorbereiden van een externe software-audit.
kind: procedure
platform: Windows Server / Microsoft 365 / Platformonafhankelijk
difficulty: gemiddeld
tech: [SAM, Windows Server, Microsoft 365, PowerShell]
tags: [licentiebeheer, compliance, software-audit, sam, software-asset-management, cal, core-licenties, true-up, microsoft-365, inventarisatie, auditvoorbereiding]
wp: [B1-K1-W1, B1-K1-W2, P2-K2-W2]
related: [ontwerp-schaduw-it-beheersen-saas-beleid, capaciteitsplanning, technische-risicoanalyse, runbook-standaardprocedure-sop-sjabloon]
status: practice
errorcodes: []
source: ISO/IEC 19770 Software Asset Management | https://www.iso.org | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure om het software- en licentiebeheer (Software Asset Management, SAM) zo in te richten dat de organisatie aantoonbaar compliant blijft en zonder paniek een formele leveranciersaudit (bijvoorbeeld van Microsoft, Oracle of Adobe) kan doorstaan.

## Overzicht van veelvoorkomende licentiemodellen

Elke softwareleverancier hanteert eigen meeteenheden. Een verschil tussen ingekochte rechten (entitlements) en daadwerkelijk gebruik leidt bij een audit tot onverwachte naheffingen (true-up) of boetes.

| Licentiemodel | Meeteenheid | Voorbeeld | Belangrijkste aandachtspunt |
| --- | --- | --- | --- |
| Per gebruiker (Named User) | Uniek persoonlijk account | Microsoft 365 E3, Adobe CC | Uitdiensttreders direct intrekken en geen gedeelde accounts |
| Per apparaat (Device) | Fysieke of virtuele werkplek | Device CAL, Office LTSC | Ook afgeschreven maar nog actieve AD-objecten opschonen |
| Per fysieke core | Aantal CPU-cores op de host | Windows Server Standard/Datacenter, SQL Server | Minimum aantal cores per processor/server en virtuele hosts tellen mee |
| Client Access License (CAL) | Gebruikers of apparaten die server benaderen | Windows Server CAL, RDS CAL | Vaak vergeten naast de basis-serverlicentie |

## Inrichting van het auditdossier en inventarisatie

Leg elk kwartaal een actuele Effective License Position (ELP) vast: vergelijk alle facturen en contracten met geautomatiseerde inventarisatiedata uit je CMDB, MDM of serveromgeving. Verzamel serverhardware en OS-versies centraal met een read-only script.

```powershell safe
# Inventariseer Windows Server-hosts, CPU-cores en OS-editie voor core-licentietelling
$Servers = @("SRV-01.contoso.local", "SRV-02.contoso.local", "SRV-HV01.contoso.local")

$Resultaat = foreach ($Server in $Servers) {
    $OS  = Get-CimInstance -ComputerName $Server -ClassName Win32_OperatingSystem
    $CPU = Get-CimInstance -ComputerName $Server -ClassName Win32_Processor
    [PSCustomObject]@{
        Servernaam   = $Server
        OS           = $OS.Caption
        Sockets      = ($CPU | Measure-Object).Count
        FysiekeCores = ($CPU | Measure-Object -Property NumberOfCores -Sum).Sum
        Datum        = (Get-Date -Format "yyyy-MM-dd")
    }
}

$Resultaat | Export-Csv -Path "C:\SAM\server-inventarisatie.csv" -NoTypeInformation -Encoding UTF8
```

Bewaar de bewijsstukken gestructureerd in een beveiligde auditmap:

```text safe
\SAM-Dossier\
  01-Contracten-en-Facturen\     (EA, CSP-overeenkomsten, OEM-facturen)
  02-Inventarisatie-Exports\     (AD, Intune, VMware/Hyper-V core-overzichten)
  03-ELP-Vergelijking\           (Gekocht vs. in gebruik, onderbouwing afwijkingen)
  04-Audit-Communicatie\         (NDA, scope-afbakening, vragenlijst leverancier)
```

> [!VERIFIEER] Licentieregels voor virtualisatie, fail-over nodes, downgrade-rechten en SaaS-abonnementen veranderen regelmatig per leverancier en contractvorm (zoals Microsoft Product Terms). Controleer altijd de actuele contractvoorwaarden met de inkoper of licentiepartner voordat je rapportages extern deelt.

## Voorbeeld

Een voorbeelduitvoer van de interne ELP-controle op `SRV-01.contoso.local` (`10.20.10.5`) laat direct een tekort zien dat nog vóór de externe audit kan worden opgelost.

```text output
Product                          Ingekocht  InGebruik  Verschil  Status
-------------------------------  ---------  ---------  --------  ------------------
Windows Server 2022 Std (Cores)         64         64         0  Compliant
Windows Server User CAL                120        128        -8  Actie nodig (tekort)
Microsoft 365 Business Premium         135        122       +13  Overgelicentieerd
SQL Server 2022 Std (Cores)              8          8         0  Compliant
```

## Veelvoorkomende fouten

- **Ruwe inventarisatiedata ongecontroleerd aan de auditor sturen:** Verouderde computeraccounts, gedeactiveerde gebruikers en uitgeschakelde test-VM's worden anders onterecht meegeteld als actief licentiegebruik.
- **Virtualisatieclusters onderschatten:** Bij een Hyper-V- of VMware-cluster waarop VM's vrij kunnen verhuizen (Live Migration / vMotion), moeten vaak alle fysieke hosts in het cluster volledig zijn gelicentieerd.
- **CAL's en externe gebruikers vergeten:** Zelfs een netwerkprinter of gastaccount die DHCP/DNS op een Windows Server gebruikt, kan onder bepaalde voorwaarden een CAL vereisen.
- **Geen duidelijke audit-scope en NDA afspreken:** Zonder schriftelijke afbakening van periode, entiteiten en producten loopt een audit onnodig breed uit.

## Controle achteraf

Voer een snelle controle uit op inactieve maar nog gelicentieerde accounts in Active Directory en verifieer of het gegenereerde CSV-overzicht compleet en leesbaar is.

```powershell safe
# Controleer het exportbestand en tel het aantal geregistreerde servers
Import-Csv -Path "C:\SAM\server-inventarisatie.csv" | Format-Table -AutoSize
```
---
id: ontwerp-schaduw-it-beheersen-saas-beleid
title: Schaduw-IT beheersen met SaaS-beleid en applicatiegovernance
category: ontwerp
subcategory: Cloud en Governance
description: Ontwerp een praktisch SaaS-acceptatiebeleid en technische maatregelen om schaduw-IT op te sporen, te beoordelen en gecontroleerd te integreren.
kind: template
platform: Microsoft Entra ID / Firewall / Platformonafhankelijk
difficulty: gemiddeld
tech: [Entra ID, CASB, SaaS, DNS-filtering]
tags: [schaduw-it, shadow-it, saas-beleid, casb, entra-id, oauth-consent, cloud-governance, applicatiebeheer, datalek, privacy, proxy-logs]
wp: [B1-K1-W1, B1-K1-W2, P2-K1-W2]
related: [ontwerp-licentie-compliance-auditvoorbereiding, avg-gdpr-privacy-voor-it-beheer, technische-risicoanalyse, wijzigingsbeheer-rfc-sjabloon]
status: practice
errorcodes: []
source: NCSC - Cloudbeveiliging en SaaS-beheer | https://www.ncsc.nl | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerp om ongeautoriseerde cloudapplicaties en AI-diensten (schaduw-IT) binnen de organisatie zichtbaar te maken en terug te dringen. Medewerkers kiezen vaak zelf een SaaS-tool omdat een bestaand proces te traag is; een goed SaaS-beleid combineert daarom duidelijke grenzen met een snelle, veilige aanvraagroute.

## Risicoclassificatie voor SaaS-applicaties

Beoordeel elke ontdekte of aangevraagde SaaS-dienst op vaste criteria en deel de applicatie in één van vier beheerstatussen in.

| Status | Kenmerk | Technische maatregel | Voorbeeld |
| --- | --- | --- | --- |
| Goedgekeurd (Sanctioned) | Verwerkersovereenkomst, SSO en MFA ingericht | Opnemen in bedrijfsportaal en CMDB | Microsoft 365, bedrijfs-CRM |
| In beoordeling (Under Review) | Nieuwe aanvraag vanuit afdeling | Tijdelijk toestaan zonder vertrouwelijke data | Nieuwe diagram- of projecttool |
| Ontmoedigd (Unsanctioned) | Overlapt met goedgekeurde tool | Waarschuwingspagina tonen, alternatief aanbieden | Privé Dropbox naast OneDrive |
| Geblokkeerd (Blocked) | Hoog datalekrisico of onbekende locatie | Blokkeren op firewall/DNS en OAuth-consent intrekken | Ongeautoriseerde bestandsdelers |

## Sjabloon voor een SaaS-aanvraag en technische beheersing

Combineer een helder beleidsdocument met technische handhaving. Beperk in Microsoft Entra ID bijvoorbeeld dat gebruikers zelfstandig OAuth-toestemming (User Consent) mogen geven aan onbekende cloudapps die toegang vragen tot e-mail of OneDrive.

```yaml change
# Sjabloon SaaS-beoordelingsformulier (opnemen in RFC of TOPdesk)
applicatie_naam: "DiagramCloud Pro"
aanvrager_afdeling: "Afdeling Beheer"
zakelijk_doel: "Maken van netwerkdiagrammen voor wijzigingsvoorstellen"
data_classificatie: "Intern" # Keuze: Openbaar, Intern, Vertrouwelijk, Geheim
persoonsgegevens_verwerkt: false
beveiligingseisen:
  sso_saml_of_oidc: true
  mfa_ondersteund: true
  data_opslag_regio: "EU (EER)"
  verwerkersovereenkomst_beschikbaar: true
  audit_logging_beschikbaar: true
eigenaar_business: "Teamleider Infrastructuur"
eigenaar_it: "Applicatiebeheerder"
besluit: "Goedgekeurd onder voorwaarde van SSO-koppeling via Entra ID"
```

Inventariseer daarnaast periodiek welke externe applicaties al gekoppeld zijn aan bedrijfsaccounts (bijvoorbeeld via Microsoft Graph PowerShell).

```powershell safe
# Overzicht van door gebruikers of beheerders verleende OAuth-machtigingen in Entra ID
Connect-MgGraph -Scopes "Application.Read.All", "DelegatedPermissionGrant.Read.All"

Get-MgOauth2PermissionGrant -All |
    Select-Object ClientId, ConsentType, PrincipalId, Scope |
    Export-Csv -Path "C:\Audit\entra-oauth-grants.csv" -NoTypeInformation -Encoding UTF8
```

> [!VERIFIEER] De exacte licentievereisten voor Cloud Discovery (zoals Microsoft Defender for Cloud Apps) en de naamgeving van Entra ID-consentinstellingen verschillen per Microsoft 365-plan. Verifieer de beschikbare functies in de tenant voordat je automatische blokkades activeert.

## Voorbeeld

Een maandelijkse analyse van firewall- en proxylogs op `FW-EDGE-01.contoso.local` (`10.20.10.1`) levert dit overzicht op voor het beheeroverleg.

```text output
SaaS-dienst             Gebruikers  Upload(30d)  SSO   Status          Actie
----------------------  ----------  -----------  ----  --------------  ---------------------------
OneDrive for Business          142     412,5 GB  Ja    Goedgekeurd     Geen
WeTransfer (Gratis)             19       8,4 GB  Nee   Geblokkeerd     Blokkeer + verwijs naar SharePoint
Trello (Gratis)                  7       0,3 GB  Nee   Ontmoedigd      Migreer borden naar MS Planner
PublicAI-Chat                   24       1,1 GB  Nee   In beoordeling  Beleid + veilige enterprise-variant
```

## Veelvoorkomende fouten

- **Alleen blokkeren zonder alternatief:** Als medewerkers hun werk niet kunnen doen, wijken ze uit naar hun eigen smartphone met 5G en verdwijnt het zicht volledig.
- **OAuth-koppelingen vergeten:** Zelfs als een website op de bedrijfsfirewall is geblokkeerd, kan een eerder goedgekeurde OAuth-token vanaf buitenaf nog steeds mailboxen of bestanden uitlezen.
- **Geen applicatie-eigenaar aanwijzen:** Zonder vaste eigenaar blijft een ooit goedgekeurde SaaS-tool jarenlang doorlopen zonder periodieke toegangs- en factuurcontrole.
- **Alleen naar IT-budget kijken:** Veel schaduw-IT wordt via afdelingsdeclaraties of zakelijke creditcards betaald; stem daarom periodiek af met Financiën.

## Controle achteraf

Controleer na het aanscherpen van het SaaS-beleid of de Admin Consent Workflow werkt door een testgebruiker een niet-goedgekeurde SaaS-app te laten koppelen en de geblokkeerde aanvraag in het portaal te verifiëren.

```powershell safe
# Controleer het huidige consent-beleid voor gebruikerstoestemming in Entra ID
Get-MgPolicyAuthorizationPolicy |
    Select-Object DisplayName, PermissionGrantPolicyIdsAssignedToDefaultUserRole
```
---
id: ontwerp-byod-cope-cyod-toestelbeleid
title: Toestelbeleid ontwerpen met BYOD, COPE, CYOD en COBO
category: ontwerp
subcategory: Werkplek en Mobile Device Management
description: Vergelijking van toestelmodellen (BYOD, COPE, CYOD, COBO) en een ontwerp voor veilig eindpuntbeheer met MDM en MAM.
kind: reference
platform: Windows / macOS / iOS / Android
difficulty: gemiddeld
tech: [Microsoft Intune, MDM, MAM, Conditional Access]
tags: [byod, cope, cyod, cobo, toestelbeleid, mdm, mam, intune, werkplekbeheer, eindpuntbeveiliging, conditional-access, mobile-devices]
wp: [B1-K1-W1, B1-K1-W2, P2-K1-W1]
related: [ontwerp-thuiswerkplek-ergonomie-beveiligingseisen, ontwerp-schaduw-it-beheersen-saas-beleid, requirements-verzamelen, technische-risicoanalyse]
status: general
errorcodes: []
source: Microsoft Learn - Intune apparaat- en app-beheer | https://learn.microsoft.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit referentieontwerp wanneer je voor een organisatie een passend toestelbeleid (laptops, tablets en smartphones) moet kiezen en technisch moet vertalen naar beheer- en beveiligingsprofielen. Het juiste model brengt kosten, gebruikerstevredenheid, privacy en informatiebeveiliging in balans.

## Vergelijking van toestelmodellen

Het eigendom van de hardware bepaalt hoeveel technische controle de IT-afdeling mag en kan uitoefenen zonder de privacy van de medewerker te schenden.

| Model | Betekenis | Eigenaar | Privégebruik | Aanbevolen beheer |
| --- | --- | --- | --- | --- |
| BYOD | Bring Your Own Device | Medewerker | Ja (volledig) | MAM (App Protection Policies), geen volledige wipe |
| CYOD | Choose Your Own Device | Organisatie (keuze uit catalogus) | Beperkt toegestaan | MDM met gescheiden werkprofiel |
| COPE | Corporate-Owned, Personally Enabled | Organisatie | Ja (binnen beleid) | MDM + werkprofiel (Android Enterprise / Apple User Enrollment) |
| COBO | Corporate-Owned, Business Only | Organisatie | Nee | Volledige MDM (Supervised / Autopilot) met strikte app-allowlist |

## Technisch ontwerp van beveiligingsprofielen

Vertaal het gekozen beleidsmodel naar concrete eisen in je Endpoint Management-platform (zoals Microsoft Intune) en handhaaf toegang via Conditional Access. Bij BYOD bescherm je uitsluitend de bedrijfsgegevens binnen beheerde apps (MAM), zodat IT bij uitdiensttreding alleen bedrijfsdata wist (Selective Wipe) en privéfoto's ongemoeid laat.

```yaml change
# Ontwerpmatrix beveiligingsbeleid per toestelmodel (Intune / MDM-basis)
toestelbeleid:
  byod_mam:
    toestelregistratie_verplicht: false
    app_pin_min_cijfers: 6
    kopieren_naar_prive_apps: "Geblokkeerd"
    opslaan_buiten_onedrive: "Geblokkeerd"
    jailbreak_of_root_toestaan: false
    actie_bij_uitdiensttreding: "Selective Wipe (alleen bedrijfsdata in apps)"

  cope_mdm:
    toestelregistratie_verplicht: true
    werkprofiel_gescheiden: true
    schijfversleuteling_verplicht: true
    os_patch_achterstand_max_dagen: 14
    conditional_access: "Alleen compliant apparaten"
    actie_bij_verlies: "Werkprofiel of volledig apparaat wissen op afstand"

  cobo_mdm:
    toestelregistratie_verplicht: true
    enrollment_methode: "Windows Autopilot / Apple ADE / Android Zero-Touch"
    app_store_toegang: "Alleen goedgekeurde bedrijfsapps"
    usb_opslag_toestaan: false
    actie_bij_verlies: "Directe Remote Wipe + BitLocker/FileVault-sleutel intrekken"
```

> [!VERIFIEER] Controleer altijd met HR, de ondernemingsraad (OR) en de Functionaris Gegevensbescherming (FG) welke MDM-functies (zoals locatiebepaling of app-inventarisatie op COPE- en BYOD-toestellen) juridisch zijn toegestaan binnen de organisatie.

## Voorbeeld

Hieronder zie je de samenvatting van een nalevingscontrole (compliance check) vanuit de beheeromgeving van `contoso.local` voor verschillende toestelgroepen.

```text output
Groep                Model  Apparaten  Compliant  Niet-compliant  Oorzaak niet-compliant
-------------------  -----  ---------  ---------  --------------  ----------------------------------
WKS-Laptops-Corp     COBO         118        115               3  Windows-updates > 14 dagen oud
MOB-Smartphones-IT   COPE          42         41               1  PIN-beleid nog niet toegepast
MOB-Prive-Consult    BYOD          27         25               2  Outlook-app verouderd (MAM blokkeert)
```

## Veelvoorkomende fouten

- **Volledige MDM-inschrijving afdwingen op privétoestellen (BYOD):** Dit veroorzaakt privacybezwaren en het risico dat een beheerder per ongeluk privégegevens wist bij een Full Wipe.
- **Geen duidelijke afspraken over ondersteuning en schade:** Leg in de gebruikersovereenkomst vast wat de servicedesk bij BYOD wel en niet ondersteunt (best-effort op bedrijfsapps, geen hardwarereparatie).
- **Vergeten dat webmail het app-beleid kan omzeilen:** Als MAM alleen mobiele apps beschermt, maar medewerkers via een privébrowser bestanden mogen downloaden, lekt data alsnog weg; blokkeer downloads op onbeheerde browsers met Conditional Access App Control.
- **Offboarding niet automatiseren:** Bij ontslag of diefstal moet een medewerker binnen minuten via één procedure worden geblokkeerd en selectief gewist.

## Controle achteraf

Verifieer via Microsoft Graph of het beheerportaal welke ingeschreven apparaten niet compliant zijn, zodat je tijdig kunt opvolgen voordat Conditional Access de toegang blokkeert.

```powershell safe
# Lijst van niet-compliante beheerde apparaten opvragen in Microsoft Intune
Connect-MgGraph -Scopes "DeviceManagementManagedDevices.Read.All"

Get-MgDeviceManagementManagedDevice -Filter "complianceState ne 'compliant'" |
    Select-Object DeviceName, OperatingSystem, ComplianceState, UserPrincipalName |
    Format-Table -AutoSize
```
---
id: ontwerp-thuiswerkplek-ergonomie-beveiligingseisen
title: Thuiswerkplek ontwerpen met ergonomie- en beveiligingseisen
category: ontwerp
subcategory: Werkplekontwerp en Beveiliging
description: Eisenlijst en technisch ontwerp voor een gezonde, ergonomische en veilig aangesloten thuiswerkplek conform Arbo- en beveiligingsrichtlijnen.
kind: template
platform: Windows 11 / macOS / Platformonafhankelijk
difficulty: beginner
tech: [BitLocker, VPN, MFA, Wi-Fi WPA3]
tags: [thuiswerkplek, ergonomie, arbo, thuiswerken, beveiligingseisen, bitlocker, vpn, zero-trust, werkplekontwerp, schermwerk, wpa3, mfa]
wp: [B1-K1-W1, B1-K1-W3, P2-K1-W1]
related: [ontwerp-byod-cope-cyod-toestelbeleid, requirements-verzamelen, technische-risicoanalyse, avg-gdpr-privacy-voor-it-beheer]
status: general
errorcodes: []
source: Arboportaal - Beeldschermwerk en thuiswerken | https://www.arboportaal.nl | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerp en deze checklist bij het inrichten of goedkeuren van standaard thuiswerkplekken voor medewerkers. Werkgevers hebben vanuit de Arbowet een zorgplicht voor een gezonde beeldschermwerkplek (ook thuis), terwijl IT ervoor moet zorgen dat bedrijfsgegevens op een thuisnetwerk net zo goed beschermd zijn als op kantoor.

## Overzicht van ergonomie- en beveiligingseisen

Combineer fysieke Arbo-eisen en technische informatiebeveiliging in één standaard thuiswerkpakket, zodat iedere nieuwe medewerker uniform en veilig aan de slag kan.

| Domein | Onderdeel | Concrete minimumeis |
| --- | --- | --- |
| Ergonomie | Beeldscherm | Extern scherm (minimaal 24 inch) op armlengte (50-70 cm), bovenrand op ooghoogte |
| Ergonomie | Invoerapparatuur | Los toetsenbord en externe muis bij langdurig laptopgebruik (langer dan 2 uur per dag) |
| Ergonomie | Zithouding en licht | Verstelbare stoel/bureau (onderarmen horizontaal), scherm haaks op raam tegen schittering |
| Endpoint | Versleuteling en login | Volledige schijfversleuteling (BitLocker/FileVault), MFA en automatische schermvergrendeling (5 min) |
| Netwerk | Verbinding en thuisrouter | Versleutelde VPN of Zero Trust-toegang, Wi-Fi minimaal WPA2-AES of WPA3, standaard routerwachtwoord gewijzigd |
| Fysiek | Omgeving en privacy | Privacyschermfilter bij meekijkrisico, laptop niet onbeheerd laten, huisgenoten geen toegang |

## Sjabloon standaard thuiswerkpakket en lokale beveiligingscheck

Leg het standaardpakket vast als basis voor inkoop en onboarding van thuiswerkers.

```yaml change
# Standaardontwerp thuiswerkplek (contoso.local)
thuiswerkpakket:
  hardware:
    laptop: "Zakelijke laptop (COBO/Autopilot) met TPM 2.0"
    monitor: "27 inch IPS-monitor met USB-C docking en hoogteverstelling"
    randapparatuur: "Draadloos toetsenbord, ergonomische muis, headset met noise-cancelling"
    privacy_accessoire: "Magnetisch privacyfilter en webcam-schuifje"
  beveiligingsbaseline:
    schijfversleuteling: "BitLocker XTS-AES 256 (herstelcode in Entra ID)"
    schermvergrendeling_sec: 300
    lokaal_admin_account: false
    netwerktoegang: "Always-On VPN of Entra Private Access + MFA"
    printerbeleid: "Niet printen op privéprinters; documenten digitaal verwerken"
```

Met het onderstaande PowerShell-script controleert een beheerder of servicedeskmedewerker lokaal of een Windows 11-thuiswerklaptop aan de belangrijkste technische basiseisen voldoet.

```powershell safe
# Lokale controle van BitLocker, Windows Firewall en schermbeveiliging op een thuiswerklaptop
$BitLocker = Get-BitLockerVolume -MountPoint "C:" | Select-Object MountPoint, ProtectionStatus, EncryptionMethod
$Firewall  = Get-NetFirewallProfile | Select-Object Name, Enabled
$Netwerk   = Get-NetConnectionProfile | Select-Object Name, NetworkCategory

[PSCustomObject]@{
    Computer          = $env:COMPUTERNAME
    BitLockerActief   = $BitLocker.ProtectionStatus
    Versleuteling     = $BitLocker.EncryptionMethod
    FirewallProfielen = ($Firewall | Where-Object { $_.Enabled -eq $true }).Name -join ", "
    Netwerkprofiel    = $Netwerk.NetworkCategory
} | Format-List
```

> [!VERIFIEER] Fiscale vergoedingen voor thuiswerkfaciliteiten (zoals de werkkostenregeling in Nederland) en specifieke Arbo-afspraken verschillen per cao en organisatie. Stem het budget en eigendom van meubilair altijd af met HR.

## Voorbeeld

Uitvoer van de thuiswerk-baselinetest op een werkplek `LPT-THUIS-042` (`10.20.40.18` via VPN) tijdens een servicedeskcontrole.

```text output
Computer          : LPT-THUIS-042
BitLockerActief   : On
Versleuteling     : XtsAes256
FirewallProfielen : Domain, Private, Public
Netwerkprofiel    : Public
```

Het netwerkprofiel staat thuis bij voorkeur op `Public`, zodat Windows bestands- en printerdeling op het thuisnetwerk automatisch blokkeert tegen mogelijk onveilige IoT-apparaten op hetzelfde Wi-Fi-netwerk.

## Veelvoorkomende fouten

- **Urenlang werken op alleen een laptopscherm:** Dit leidt snel tot nek- en schouderklachten; een extern scherm of laptopstandaard met los toetsenbord en muis is essentieel.
- **Thuisnetwerk als vertrouwd (Private) instellen:** Ongepatchte smart-tv's, camera's of privélaptops in hetzelfde thuisnetwerk vormen een risico als de werkplekfirewall openstaat voor lokaal verkeer.
- **Zakelijke documenten printen op een privéprinter:** Papieren met persoonsgegevens belanden vaak bij het oud papier in plaats van een papierversnipperaar en leveren een datalekrisico op.
- **Geen vaste afspraken over updates bij weinig kantoorbezoek:** Zorg dat OS-updates, antivirusdefinities en groepsbeleid ook via internet (bijv. Intune/Windows Update for Business) worden bijgewerkt en niet alleen via het kantoornetwerk.

## Controle achteraf

Laat nieuwe thuiswerkers na inrichting een korte zelfcheck invullen (ergonomie en fysieke privacy) en controleer op afstand of de VPN-tunnel of cloudbeheerverbinding actief rapporteert.

```powershell safe
# Controleer of de VPN-verbinding actief is en welke tunnel wordt gebruikt
Get-VpnConnection | Select-Object Name, ConnectionStatus, TunnelType, SplitTunneling
```
