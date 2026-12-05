---
id: windows-bitlocker-herstelprompt
title: BitLocker-herstelprompt op een Windows-client afhandelen
category: windows
subcategory: Beveiliging en versleuteling
description: Help een gebruiker veilig bij een BitLocker-herstelprompt: herken de apparaat- en sleutel-ID, vind de juiste herstelcode en leg de aanleiding vast.
kind: troubleshooting
platform: Windows 10/11, BitLocker
difficulty: gemiddeld
tech: [Windows, BitLocker, Microsoft Entra ID, Active Directory]
tags: [bitlocker, herstelcode, recovery key, herstelscherm, versleuteling, TPM]
related: [windows-bitlocker-schijfversleuteling, windows-opstartproblemen-bcdedit-winre, logs-verzamelen-interpreteren]
status: official
errorcodes: []
source: Microsoft Learn - BitLocker recovery overview | https://learn.microsoft.com/en-us/windows/security/operating-system-security/data-protection/bitlocker/recovery-overview | official | 2026-12-01
source: Microsoft Learn - BitLocker recovery process | https://learn.microsoft.com/en-us/windows/security/operating-system-security/data-protection/bitlocker/recovery-process | official | 2026-12-01
---
## Doel

Een BitLocker-herstelprompt vraagt om de herstelcode voordat Windows of een versleutelde schijf toegankelijk wordt. Behandel de 48-cijferige herstelcode als een wachtwoord: de code ontgrendelt de schijf en hoort niet in een ticket, chat of screenshot te staan.

## Diagnosepad

1. **Leg de situatie vast.** Noteer welk apparaat en welke schijf het betreft, wanneer de prompt verscheen en welke wijziging eraan voorafging, zoals firmware-, boot- of hardwarewijziging. Vraag de gebruiker geen beveiligingsinstellingen te wijzigen.
2. **Controleer de herstel-ID.** Noteer de korte sleutel-ID die op het BitLocker-scherm wordt getoond. Deze ID helpt bij het selecteren van de juiste opgeslagen herstelcode; de ID zelf is geen ontgrendelcode.
3. **Zoek de code via het goedgekeurde kanaal.** Afhankelijk van de organisatie kan de herstelcode in Microsoft Entra ID, Active Directory Domain Services, een beheersysteem of een door de organisatie beheerde back-up zijn opgeslagen. Een gebruiker kan bij een apparaat dat aan het werk- of schoolaccount is gekoppeld mogelijk via `myaccount.microsoft.com` onder **Devices** de BitLocker-sleutels zien. Volg het interne identiteitscontroleproces.
4. **Vergelijk de sleutel-ID.** Gebruik alleen een code waarvan de bijbehorende ID overeenkomt met de prompt. Laat de gebruiker de code rechtstreeks op het apparaat invoeren volgens de scherminstructies; sla de code niet op in het ticket.
5. **Controleer toegang en oorzaak.** Als de juiste code ontbreekt, niet werkt of het apparaat na invoer opnieuw om herstel vraagt, stop dan met herhaalde pogingen en escaleer naar endpointbeheer. Leg na herstel de aanleiding vast en controleer of het apparaat normaal start.

## Veilige controles

- Bevestig het apparaatlabel of serienummer via de inventaris en de gebruiker; gebruik niet alleen een computernaam die de gebruiker uit het hoofd noemt.
- Controleer dat de herstel-ID overeenkomt voordat iemand een herstelcode invoert.
- Vraag na herstel of er recente firmware-, Secure Boot-, TPM-, dockingstation- of bootconfiguratiewijzigingen waren. Deze context helpt beheer de oorzaak onderzoeken.
- Maak bij een onduidelijke prompt een foto zonder de code of andere gevoelige gegevens zichtbaar te maken.

## Escaleren

Escalatie is nodig als er geen passende sleutel beschikbaar is, het account of apparaat niet aan de organisatie kan worden gekoppeld, de code wordt geweigerd of de prompt terugkeert na een succesvolle ontgrendeling. Vermeld tijdstip, apparaat-ID, herstel-ID, schijf, aanleiding en uitgevoerde stappen. Deel de volledige herstelcode alleen via het goedgekeurde beveiligde proces.

> [!WAARSCHUWING] Wis de TPM niet, wijzig Secure Boot niet en voer geen reset of herinstallatie uit om de prompt te omzeilen. Zulke acties kunnen toegang tot gegevens verder bemoeilijken. Volg het herstelproces van de organisatie.

***

---
id: windows-hello-pin-herstel
title: Windows Hello for Business-pincode herstellen
category: windows
subcategory: Aanmelden en accounts
description: Help een gebruiker met een vergeten Windows Hello for Business-pincode via de beschikbare alternatieve aanmeldmethode en controleer wanneer netwerk- of beheerondersteuning nodig is.
kind: troubleshooting
platform: Windows 10/11, Windows Hello for Business
difficulty: gemiddeld
tech: [Windows, Windows Hello for Business, Microsoft Entra ID]
tags: [windows hello, pincode, pin, aanmelden, biometrie, pin reset]
related: [aanmelden-domeinverbinding-diagnosepad, mfa-authenticatie, entra-conditional-access-concept, logs-verzamelen-interpreteren]
status: official
errorcodes: []
source: Microsoft Learn - PIN reset | https://learn.microsoft.com/en-us/windows/security/identity-protection/hello-for-business/hello-feature-pin-reset | official | 2026-12-01
source: Microsoft Learn - Windows Hello for Business FAQ | https://learn.microsoft.com/en-us/windows/security/identity-protection/hello-for-business/faq | official | 2026-12-01
---
## Doel

Dit diagnosepad geldt voor beheerde apparaten met Windows Hello for Business. Een pincode is gekoppeld aan het apparaat en is niet hetzelfde als het accountwachtwoord. Verwijder niet direct het Hello-profiel of de sleutels van het apparaat.

## Diagnosepad

1. **Bepaal wat niet werkt.** Vraag of de gebruiker de pincode is vergeten, de pincode wordt geweigerd, of alleen gezichts- of vingerafdrukherkenning faalt. Noteer of aanmelden met wachtwoord of een andere optie nog lukt.
2. **Controleer alternatieve aanmelding.** Als wachtwoord of een andere goedgekeurde methode werkt, meld aan met die methode. Voor biometrie die tijdelijk niet beschikbaar is, meldt de gebruiker zich eerst aan met een alternatieve methode, zoals de pincode; daarna kan biometrie weer beschikbaar worden.
3. **Gebruik de ingebouwde pincode-hersteloptie.** Kies bij de pincode-aanmeldoptie **Ik ben mijn pincode vergeten** en volg de verificatiestappen. De organisatie kan aanvullende verificatie of beleid vereisen. Voer dit alleen uit op het apparaat van de gebruiker en laat de gebruiker zelf de verificatie afronden.
4. **Controleer netwerkvereisten.** Bij hybride Entra-join kan herstel afhankelijk van de configuratie verbinding met het bedrijfsnetwerk en een domeincontroller vereisen. Voor sommige on-premises configuraties is ook toegang tot federatieservices nodig. Probeer herstel op het bedrijfsnetwerk of via de goedgekeurde VPN als de instructies aangeven dat dit vereist is.
5. **Escaleer als de hersteloptie ontbreekt of faalt.** Laat endpointbeheer controleren of de organisatie PIN recovery heeft ingeschakeld, of apparaatregistratie klopt en of Conditional Access of registratiebeleid de aanvraag blokkeert.

## Wat niet doen

- Verwijder niet handmatig de Windows Hello-container of sleutels om een vergeten pincode te herstellen. Een container-reset kan ook passkeys op het apparaat verwijderen.
- Laat de gebruiker niet herhaaldelijk willekeurige pincodes proberen; Windows beschermt tegen herhaalde pogingen en kan tijdelijk blokkeren.
- Vraag niet om wachtwoord-, MFA- of herstelcodes in een ticket.

## Escalatiegegevens

Noteer apparaatnaam en join-type als die bekend zijn (Entra joined, hybrid joined of on-premises), foutmelding, tijdstip, aanmeldmethode die wel werkt, beschikbaarheid van bedrijfsnetwerk/VPN en of **Ik ben mijn pincode vergeten** zichtbaar is. Leg geen pincode of verificatiegeheim vast.

> [!VERIFIEER] De aangeboden herstelmethoden en netwerkvereisten hangen af van de Windows Hello for Business-implementatie, beleidsinstellingen en join-type. Laat beheer de configuratie controleren voordat sleutels of containers worden verwijderd.

***

---
id: ad-account-lockout-diagnose
title: Active Directory-accountvergrendeling onderzoeken met gebeurtenis 4740
category: windows-server
subcategory: Active Directory
description: Onderzoek de bron van een vergrendeld domeinaccount via Security-gebeurtenis 4740, de aanroepende computer en mogelijke opgeslagen referenties.
kind: troubleshooting
platform: Windows Server 2016/2019/2022/2025, Active Directory Domain Services
difficulty: gemiddeld
tech: [Active Directory, PowerShell, Event Viewer]
tags: [active directory, account lockout, accountvergrendeling, event 4740, opgeslagen referenties]
related: [ad-gebruikers-groepen-powershell, windows-security-event-ids-4624-4625, kerberos-ntlm-authenticatie-klist, logs-verzamelen-interpreteren]
rights: Rechten om het Security-logboek op domeincontrollers te lezen; accountontgrendeling vereist gedelegeerde accountbeheerrechten
status: official
errorcodes: [4740]
source: Microsoft Learn - 4740(S): A user account was locked out | https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-10/security/threat-protection/auditing/event-4740 | official | 2026-12-01
---
## Doel

Gebruikers kunnen worden vergrendeld door herhaalde onjuiste aanmeldingen, bijvoorbeeld door een oude wachtwoordwaarde in een service, geplande taak, mobiele mailclient of opgeslagen Windows-referentie. Gebeurtenis **4740** registreert dat een account is vergrendeld. De gebeurtenis bevat onder meer de accountnaam en, indien beschikbaar, de **Caller Computer Name**.

## Diagnosepad

1. **Bevestig het account en tijdstip.** Controleer de accountnaam en vraag wanneer de gebruiker voor het laatst heeft aangemeld of een wachtwoord heeft gewijzigd.
2. **Zoek gebeurtenis 4740 op domeincontrollers.** Begin bij de domeincontroller die de vergrendeling registreerde; in een omgeving met meerdere DC's kan de gebeurtenis op een andere controller staan dan verwacht.
3. **Lees de aanroepende computer.** Gebruik `Caller Computer Name` als startpunt. Het veld noemt de computer die de poging veroorzaakte, maar verklaart niet altijd welk proces of welke gebruiker daar de oude referentie gebruikt.
4. **Controleer apparaten en services.** Kijk op de genoemde computer naar actieve sessies, mobiele mailclients, services, geplande taken, mapped drives en opgeslagen referenties. Controleer of een serviceaccount of andere beheerder legitiem verantwoordelijk is.
5. **Stop de herhaalde poging voordat je ontgrendelt.** Verwijder of werk de verouderde referentie bij volgens het change- en accountbeleid. Als de lockout blijft terugkomen, verzamel de volgende gebeurtenis en vergelijk tijdstippen en broncomputers.
6. **Ontgrendel pas na broncontrole.** Gebruik het goedgekeurde AD-beheerproces en alleen als de identiteit van de gebruiker is bevestigd en de oorzaak niet opnieuw gaat vergrendelen.

## Gebeurtenissen veilig opvragen

Voer de alleen-lezen query uit op een domeincontroller of beheerwerkplek met toegang tot de Security-logboeken. Pas het tijdvenster aan.

```powershell safe admin
Get-WinEvent -FilterHashtable @{
    LogName   = 'Security'
    Id        = 4740
    StartTime = (Get-Date).AddHours(-8)
} -MaxEvents 100 |
    Select-Object TimeCreated, MachineName, Id, Message
```

Lees de gebeurtenis in Event Viewer onder **Windows Logs > Security** als je de velden liever afzonderlijk bekijkt. De Security-logboeken kunnen persoonsgegevens bevatten; deel alleen relevante gegevens via het goedgekeurde ticketkanaal.

## Veelvoorkomende bronnen

- Windows-service of geplande taak die een oud wachtwoord gebruikt.
- Een tweede aangemeld apparaat met opgeslagen oude credentials.
- Een applicatie, VPN-verbinding of mailclient die blijft aanmelden met oude gegevens.
- Een andere beheerder of geautomatiseerd proces dat het account gebruikt.

> [!LET OP] De Caller Computer Name is een aanwijzing en geen sluitend bewijs van de applicatie die de fout veroorzaakt. Correlleer de tijd met logboeken en controleer de computer voordat je referenties wijzigt.

***

---
id: dns-aging-scavenging-beheer
title: Verouderde dynamische DNS-records veilig opruimen
category: windows-server
subcategory: DNS
description: Begrijp DNS-aging en scavenging op Windows Server, controleer bestaande instellingen en plan veilige verwijdering van verouderde dynamische records.
kind: procedure
platform: Windows Server 2016/2019/2022/2025 met DNS Server
difficulty: gevorderd
tech: [Windows Server, DNS, PowerShell, Active Directory]
tags: [dns, aging, scavenging, stale records, dynamische updates, dnsserver]
related: [dns-server-zones-records, dns-forwarders-conditional-reverse-lookup, ad-replicatie-repadmin-dcdiag, dns-werkt-niet-diagnosepad]
rights: DnsAdmins of lokale beheerder op de DNS-server; AD-geïntegreerde zone-instellingen vereisen passende domeinrechten
status: official
errorcodes: []
source: Microsoft Learn - DNS aging and scavenging in Windows Server | https://learn.microsoft.com/en-us/windows-server/networking/dns/aging-scavenging | official | 2026-12-01
source: Microsoft Learn - Configure DNS aging and scavenging in Windows Server | https://learn.microsoft.com/en-us/windows-server/networking/dns/configure-aging-scavenging | official | 2026-12-01
---
## Doel

DNS-aging houdt bij hoe lang een dynamisch DNS-record niet is bijgewerkt. Scavenging verwijdert records die als stale zijn aangemerkt. Beide functies moeten zijn ingeschakeld voordat automatische opruiming plaatsvindt. Ze staan standaard uit. Een verkeerde instelling kan geldige records verwijderen en naamresolutie verbreken.

## Inspecteer eerst de bestaande instellingen

Controleer server- en zone-instellingen voordat je iets activeert of verandert:

```powershell safe admin
Get-DnsServerScavenging -ComputerName 'DNS01'
Get-DnsServerZoneAging -ComputerName 'DNS01' -Name 'contoso.nl'
Get-DnsServerResourceRecord -ComputerName 'DNS01' -ZoneName 'contoso.nl' -Name 'werkstation01'
```

Een record met tijdstempel nul is statisch en wordt niet door scavenging verwijderd. Dynamische records hebben een tijdstempel. Controleer of de zone een ondersteund type is: standaard primaire zones en AD-geïntegreerde zones ondersteunen aging/scavenging; secundaire en stub-zones niet.

## Begrijp de timing

Een record wordt pas als stale beschouwd nadat de tijdstempel plus **No-refresh interval** en **Refresh interval** is verstreken. Een eligible record wordt verwijderd bij een volgende scavenging-pass. De scavengingperiode is dus niet hetzelfde als de stale-periode. Houd rekening met DHCP-leaseduur, registratiegedrag, DNS-updatevertraging en AD-replicatie voordat je intervallen kiest.

## Veilige invoering

1. Exporteer of back-up de zonegegevens en documenteer de huidige server- en zone-instellingen.
2. Test in een niet-productieomgeving met representatieve clients en leases.
3. Inventariseer statische en kritieke records en controleer wie dynamische updates mag uitvoeren.
4. Kies per zone één aangewezen scavenging-server om acties voorspelbaar te houden.
5. Wijzig de zone-aging en server-scavenging pas via een goedgekeurde wijziging. Begin met een beperkte scope; gebruik niet gedachteloos `-ApplyOnAllZones`.
6. Monitor de DNS Server-logboeken. Gebeurtenis 2501 geeft aan dat records zijn verwijderd; 2502 geeft aan dat de pass geen records heeft verwijderd.

## Troubleshooting

- **Er wordt niets verwijderd:** controleer of aging op de zone én scavenging op de server aan staan, of de zone in aanmerking komt en of de recordtijdstempel oud genoeg is.
- **Een geldige record verdwijnt:** stop verdere wijzigingen, herstel de record volgens het DNS-herstelbeleid en onderzoek de tijdstempel, updatebron en ingestelde intervallen.
- **Verschillende DNS-servers geven verschillende antwoorden:** query elke autoritatieve server rechtstreeks en controleer AD-replicatie voordat je concludeert dat scavenging defect is.
- **Dynamische updates herstellen niet:** controleer clientregistratie, DHCP/DNS-update-eigenaarschap en recordrechten. Het statisch maken van een bestaande record kan rechten en latere dynamische registratie beïnvloeden.

> [!GEVAAR] Trigger geen handmatige scavenging-pass en wijzig geen bestaande intervallen voordat zoneback-up, recordinventaris, test en change-goedkeuring rond zijn. Scavenging verwijdert records; verwijderde informatie is niet altijd eenvoudig terug te halen.

> [!VERIFIEER] De passende intervallen hangen af van de DHCP-leaseduur, clientregistratie en zone-architectuur. Gebruik geen voorbeeldwaarden als productie-instelling zonder die omgeving te beoordelen.

***

---
id: iis-app-pool-diagnose
title: IIS-website met gestopte application pool diagnosticeren
category: windows-server
subcategory: Webservers
description: Onderzoek een IIS-site die foutmeldingen geeft door de gekoppelde application pool, worker process, IIS-status en relevante logboeken te controleren.
kind: troubleshooting
platform: Windows Server met IIS 7 of nieuwer
difficulty: gevorderd
tech: [IIS, Windows Server, PowerShell, Event Viewer]
tags: [iis, application pool, w3wp, rapid fail protection, worker process, http 500]
related: [iis-website-installeren-beheren, applicatie-logs-onderhoud-updates, server-prestaties-get-counter-perfmon, service-start-niet-diagnosepad]
rights: IIS-beheerder of lokale beheerder voor poolbeheer en serverlogboeken
status: official
errorcodes: []
source: Microsoft Learn - Application Pools | https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/applicationpools/ | official | 2026-12-01
source: Microsoft Learn - IIS troubleshooting | https://learn.microsoft.com/en-us/troubleshoot/developer/webapps/iis/iis-welcome | official | 2026-12-01
---
## Doel

Een application pool groepeert IIS-webapplicaties achter één of meer worker processes. Als een pool stopt, kunnen de gekoppelde sites en apps geen verzoeken afhandelen. Start de pool niet herhaaldelijk opnieuw voordat je de reden van de stop hebt onderzocht.

## Diagnosepad

1. **Bepaal de impact.** Noteer de site, URL, tijd, statuscode en of één applicatie of meerdere sites zijn getroffen.
2. **Controleer de koppeling.** Open IIS Manager, selecteer de website en controleer **Basic Settings** om te zien welke application pool eraan gekoppeld is.
3. **Lees de poolstatus.** In **Application Pools** controleer je de status van de pool en eventuele foutmelding. Read-only PowerShell-controle:

```powershell safe admin
Import-Module WebAdministration
Get-WebAppPoolState -Name 'ContosoPool'
```

4. **Controleer gebeurtenissen en applicatielogboeken.** Zoek rond het tijdstip in Application en System, plus de applicatielogboeken. Kijk naar herhaalde worker-process-crashes, identity-aanmeldfouten, ontbrekende runtime/hostingcomponenten en mislukte configuratiewijzigingen.
5. **Koppel een worker process aan de pool.** Als er een `w3wp.exe`-proces bestaat, gebruik IIS Manager of `appcmd list wp` om te bepalen bij welke pool het hoort. Een lege lijst kan betekenen dat de pool geen worker process heeft gestart.
6. **Beoordeel rapid-fail protection.** Als de pool door herhaalde crashes is gestopt, zoek dan eerst de crashoorzaak in de applicatie en events. Schakel rapid-fail protection niet uit als snelle workaround.
7. **Herstel gericht.** Pas een configuratie- of applicatieherstel alleen toe als de oorzaak duidelijk is en er een change/onderhoudsvenster is. Start de pool daarna één keer en controleer de site en de logboeken.

## Alleen-lezen statuscontrole

```powershell safe admin
Import-Module WebAdministration
Get-Website | Select-Object Name, State, PhysicalPath, ApplicationPool
Get-WebAppPoolState -Name 'ContosoPool'
```

## Herstart na oorzaakonderzoek

Een herstart onderbreekt actieve verzoeken en kan bestaande gebruikerssessies raken. Gebruik dit alleen volgens het operationele change-proces nadat je logs en oorzaak hebt gecontroleerd:

```powershell change admin
Start-WebAppPool -Name 'ContosoPool'
```

## Escalatiegegevens

Lever sitenaam, poolnaam, server, tijdstip met tijdzone, HTTP-statuscode, poolstatus, relevante eventteksten, recente deployment- of configuratiewijzigingen en impact aan. Voeg geen wachtwoorden, connection strings of persoonsgegevens uit logs toe.

> [!WAARSCHUWING] Verhoog niet zomaar de crashlimiet en zet rapid-fail protection niet uit. De beveiliging voorkomt dat een instabiele applicatiepool eindeloos blijft herstarten en de server verder belast.

***

---
id: m365-authenticator-toegangsherstel
title: Microsoft Authenticator- en MFA-toegang herstellen
category: servicedesk
subcategory: Microsoft 365
description: Help een gebruiker met een nieuwe of verloren telefoon veilig bij Microsoft 365-MFA en bepaal wanneer registratieherstel door Entra-beheer nodig is.
kind: troubleshooting
platform: Microsoft 365, Microsoft Entra ID, Microsoft Authenticator
difficulty: gemiddeld
tech: [Microsoft 365, Microsoft Entra ID, MFA, Microsoft Authenticator]
tags: [mfa, authenticator, nieuwe telefoon, verloren telefoon, security info, aanmelden]
related: [mfa-authenticatie, entra-conditional-access-concept, entra-id-gebruikers-groepen-graph, m365-licenties-toewijzen]
status: official
errorcodes: []
source: Microsoft Support - Troubleshoot problems with Microsoft Authenticator | https://support.microsoft.com/en-us/authenticator/troubleshoot-problems-with-microsoft-authenticator | official | 2026-12-01
source: Microsoft Support - Verifying your identity when signing in | https://support.microsoft.com/en-us/accounts-billing/work-school/verifying-your-identity-when-signing-in | official | 2026-12-01
---
## Doel

Dit artikel behandelt een werk- of schoolaccount dat MFA via Microsoft Authenticator vraagt terwijl de gebruiker een andere telefoon heeft, geen pushmelding ontvangt of de oude telefoon niet meer heeft. De beschikbare opties hangen af van de verificatiemethoden en het beleid van de organisatie.

## Diagnosepad

1. **Controleer het account.** Bevestig dat de gebruiker het juiste werk- of schoolaccount probeert te openen en niet een persoonlijk Microsoft-account met een vergelijkbaar adres.
2. **Als de oude telefoon nog beschikbaar is:** open Authenticator op het oude toestel en controleer of de juiste accountvermelding aanwezig is. Bij goedkeuring op het oude toestel meldt de gebruiker zich aan en voegt daarna de nieuwe telefoon toe via de pagina **Security info** op `mysignins.microsoft.com/security-info`.
3. **Als de gebruiker al een andere verificatiemethode heeft:** kies op het aanmeldscherm **Use another verification method** (of de overeenkomstige gelokaliseerde optie) en voltooi de bestaande methode. Na toegang werkt de gebruiker Security info bij en test de nieuwe methode voordat het oude toestel wordt gewist.
4. **Als alleen meldingen ontbreken:** controleer netwerktoegang, datum/tijd op de telefoon, pushmeldingen voor Authenticator en of de juiste account in de app staat. Controleer ook of de app en, op beheerde telefoons, Company Portal bijgewerkt zijn.
5. **Als alle geregistreerde methoden ontoegankelijk zijn:** laat de gebruiker niet zelf nieuwe registratie omzeilen. Verifieer de identiteit volgens het interne proces en escaleer naar Entra-beheer voor de goedgekeurde reset- of herstelprocedure. Een tijdelijke toegangsmethode mag alleen volgens het beheerbeleid worden uitgegeven.
6. **Na herstel:** laat de gebruiker de nieuwe methode testen, werk de Security info bij en controleer of aanmelden bij de bedoelde Microsoft 365-app lukt.

## Veiligheidsregels

- Vraag nooit om een MFA-code, pushgoedkeuring, wachtwoord of herstelcode.
- Keur geen onverwachte Authenticator-prompt goed; laat de gebruiker de poging weigeren en het account melden volgens het securityproces.
- Verwijder de oude authenticator-registratie niet voordat een werkende nieuwe methode is getest, behalve als securitybeheer dat na identiteitscontrole opdraagt.
- Reset MFA niet alleen op basis van een telefoontje of e-mail. Volg de identiteitscontrole voor accountwijzigingen.

## Escalatiegegevens

Leg gebruikers-UPN, betrokken app, exacte foutmelding, tijdstip met tijdzone, oude/nieuwe telefoon beschikbaar ja/nee, werkende alternatieve methode en status van pushmeldingen vast. Neem geen verificatiegeheimen op in het ticket.

> [!VERIFIEER] Beheerdersopties, registratiebeleid en herstelmethoden kunnen per tenant en Conditional Access-beleid verschillen. Laat Entra-beheer de actuele procedure volgen en verifieer de gebruiker voordat registratie wordt aangepast.

***

---
id: sharepoint-toegang-bestanden
title: Geen toegang tot gedeelde SharePoint- of Teams-bestanden
category: servicedesk
subcategory: Applicaties en Microsoft 365
description: Diagnoseer toegangsproblemen bij gedeelde SharePoint- en Teams-bestanden door account, linktype, maplocatie en toegangsbron te controleren zonder onbedoeld rechten te verruimen.
kind: troubleshooting
platform: SharePoint in Microsoft 365, Microsoft Teams
difficulty: gemiddeld
tech: [Microsoft 365, SharePoint, Teams]
tags: [sharepoint, teams, gedeelde bestanden, toegang geweigerd, sharing link, permissies]
related: [onedrive-sync-servicedesk, toegang-geweigerd-rechten-diagnosepad, m365-licenties-toewijzen, microsoft-teams-audio-video-diagnosepad]
status: general
errorcodes: []
source: Microsoft Support - Share SharePoint files or folders | https://support.microsoft.com/en-gb/sharepoint/sharepoint-sharing-and-permissions/share-sharepoint-files-or-folders | official | 2026-12-01
source: Microsoft Support - Set up and manage access requests | https://support.microsoft.com/en-us/sharepoint/sharepoint-sharing-and-permissions/set-up-and-manage-access-requests | official | 2026-12-01
---
## Doel

Een gedeeld bestand kan in Teams, SharePoint of OneDrive staan. Toegang hangt af van de gebruikte accountidentiteit en kan komen via directe toestemming, een groep, overgeërfde site- of maprechten, of een deelkoppeling. Verleen niet direct bredere toegang voordat duidelijk is welke bron ontbreekt.

## Diagnosepad

1. **Vraag om de exacte locatie.** Noteer of de link uit een Teams-kanaal, chat, SharePoint-site, OneDrive of e-mail komt. Vraag om de URL of site-/bibliotheeknaam volgens het privacybeleid.
2. **Controleer de accountidentiteit.** Laat de gebruiker controleren met welk werk- of schoolaccount de browser is aangemeld. Een persoonlijk Microsoft-account of een ander tenantaccount kan een geldige link niet openen.
3. **Test in een browser.** Laat de gebruiker de link openen in een privévenster of aparte browsersessie en zich aanmelden met het bedoelde account. Vraag de gebruiker een actieve sessie niet uit te loggen als dit accountherstel moeilijker maakt.
4. **Lees de foutmelding.** Onderscheid “link verlopen”, “geen toegang”, “account bestaat niet in organisatie” en een blokkade van extern delen. Noteer of de fout één bestand, een hele map, site of meerdere gebruikers raakt.
5. **Controleer het linktype.** Een link kan werken voor iedereen met de link, voor mensen binnen de organisatie of alleen voor specifieke personen. Bij **Specific people** moet de ontvanger met de uitgenodigde identiteit openen. Laat de eigenaar de linkinstellingen controleren in **Manage access**.
6. **Controleer of toegang via een groep of bovenliggende map komt.** De eigenaar of sitebeheerder kan zien of machtiging direct is verleend, via een groep, een map/site is overgeërfd of via een andere link komt. De hoogste effectieve machtiging kan uit meer dan één bron komen.
7. **Vraag toegang via de eigenaar.** Als de gebruiker geen recht heeft, laat die een access request indienen of laat de site-/bestandsowner de juiste groep of link aanpassen volgens organisatiebeleid. De servicedesk verruimt niet zelf de link naar “Anyone”.
8. **Controleer tenant- of externe deelbeperkingen.** Als meerdere gebruikers dezelfde fout krijgen, of delen naar externen faalt, escaleer naar SharePoint/Microsoft 365-beheer. Site- en tenantbeleid kan sharing beperken.

## Veiligheid en escalatie

Vermeld het account, site/bibliotheek, type link, exacte fout, tijdstip en of andere gebruikers toegang hebben. Voeg geen bestandsinhoud of gevoelige sharelinks toe als die niet nodig zijn. Laat de owner bevestigen wie toegang hoort te hebben en welke bewerkingsrechten nodig zijn.

> [!WAARSCHUWING] **Remove access** of het wijzigen van een link kan directe, groeps- en overgeërfde toegang beïnvloeden. Laat alleen een bevoegde owner of sitebeheerder dat doen nadat de gewenste doelgroep is bevestigd.

> [!VERIFIEER] De naam van menu's en deelopties kan verschillen per SharePoint-ervaring en tenantbeleid. Gebruik de actuele Microsoft Support-documentatie en wijzig geen deelinstellingen op basis van een oude schermafbeelding.

***

---
id: teams-aanmeldproblemen
title: Microsoft Teams-aanmeldproblemen diagnosticeren
category: servicedesk
subcategory: Applicaties en Microsoft 365
description: Onderzoek waarom Microsoft Teams niet aanmeldt door foutcode, verbinding, clientversie, webclient en tenantbeleid stapsgewijs te controleren.
kind: troubleshooting
platform: Microsoft Teams desktop en web, Microsoft 365
difficulty: gemiddeld
tech: [Microsoft Teams, Microsoft 365, Microsoft Entra ID]
tags: [teams, aanmelden, sign-in, foutcode, conditional access, webclient]
related: [microsoft-teams-audio-video-diagnosepad, geen-internet-diagnosepad, entra-conditional-access-concept, logs-verzamelen-interpreteren]
status: official
errorcodes: [0xCAA82EE7, 0xCAA82EE2, 0xCAA20004, 0xCAA70004, 0xCAA70007]
source: Microsoft Learn - Resolve sign-in errors in Teams | https://learn.microsoft.com/en-us/troubleshoot/microsoftteams/teams-sign-in/resolve-sign-in-errors | official | 2026-12-01
---
## Doel

Dit diagnosepad gaat over aanmelden bij Teams, niet over microfoon, camera of vergaderkwaliteit. Het helpt bepalen of de oorzaak bij de gebruiker, client, netwerk of tenantbeleid ligt.

## Diagnosepad

1. **Leg foutcode en moment vast.** Noteer de exacte foutcode of fouttekst, gebruiker, apparaat, tijd met tijdzone en of aanmelden eerder op dit apparaat werkte.
2. **Controleer bereik.** Vraag of dezelfde gebruiker in andere Microsoft 365-apps kan aanmelden en of andere gebruikers op hetzelfde netwerk Teams kunnen gebruiken. Als er meer Microsoft 365-storingen zijn, controleer de interne statusprocedure en escalatie.
3. **Controleer internet en netwerkbeleid.** Fouten `0xCAA82EE7` en `0xCAA82EE2` kunnen op een netwerk- of connectiviteitsprobleem wijzen. Controleer internettoegang en laat netwerkbeheer de benodigde Microsoft 365-endpoints en firewallconfiguratie verifiëren.
4. **Werk de client bij.** Laat de gebruiker in Teams via **Settings and more > Check for updates** controleren op updates en daarna opnieuw proberen. Noteer clientversie en of de fout alleen in desktop of ook in Teams op het web voorkomt.
5. **Controleer Conditional Access.** Fout `0xCAA20004` kan wijzen op een Conditional Access-blokkade. Laat Entra-beheer de sign-in logs en policy evaluation controleren; de servicedesk verandert geen MFA- of toegangsbeleid als workaround.
6. **Behandel Office-aanmeldfouten apart.** `0xCAA70004` of `0xCAA70007`, vooral als andere Office-apps ook niet aanmelden, vraagt om onderzoek naar de bredere Office-aanmelding en verbinding. Escaleer met de foutcode en het resultaat van de controle in Teams-web.
7. **Web-only fout:** als de fout alleen in de browser optreedt, onderzoek de browseraanmelding en cookies volgens het organisatiebeleid. Probeer geen willekeurige cachewisactie die ook andere gebruikerssessies kan verwijderen.
8. **Blijvende fout:** laat beheer de Teams Sign-in diagnostic in het Microsoft 365 admin center uitvoeren als die beschikbaar is. Verzamel debuglogs alleen volgens Microsofts actuele instructie en het privacybeleid.

## Escalatiegegevens

Stuur mee: foutcode, tijdzone, UPN, Teams-versie, Windows-versie, netwerk/VPN-context, desktop versus web resultaat, andere getroffen Microsoft 365-apps en uitgevoerde veilige controles. Deel geen wachtwoord of MFA-goedkeuring.

> [!VERIFIEER] Microsoft kan diagnoseopties, foutcodes en admin center-tests wijzigen. Volg voor herinstalleren, verwijderen van cachebestanden of logverzameling de actuele procedure uit de Microsoft Learn-bron.
