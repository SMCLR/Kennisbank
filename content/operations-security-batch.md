---
id: entra-emergency-access-accounts
title: Microsoft Entra-noodaccounts (break glass) beveiligen en testen
category: security
subcategory: Identiteit en toegang
description: Richt Entra-noodaccounts in als gecontroleerde terugval bij tenant-lock-out en test de toegang, bewaking en opslag periodiek.
kind: procedure
platform: Microsoft Entra ID
difficulty: gevorderd
tech: [Microsoft Entra ID, Conditional Access, MFA]
tags: [break glass, noodaccount, emergency access, tenant lock-out, global administrator, conditional access, phishing-resistant]
related: [entra-conditional-access-concept, mfa-authenticatie, entra-id-gebruikers-groepen-graph, gecompromitteerd-account-afhandelen]
status: official
source: Microsoft Learn - Manage emergency access accounts in Microsoft Entra ID | https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/security-emergency-access | official | 2026-12-01
---
## Doel

Een storing in federatie, Conditional Access, MFA of beheeraccounts kan alle reguliere beheerders buitensluiten. Microsoft Entra-noodaccounts zijn een gecontroleerde terugval voor zo'n tenant-lock-out. Gebruik ze alleen wanneer reguliere beheeraccounts niet beschikbaar zijn.

Dit artikel behandelt Microsoft Entra ID. Een noodaccount voor cloudbeheer vervangt geen apart herstelaccount of noodprocedure voor Active Directory Domain Services, een identity provider of andere platforms.

## Inrichtingsprocedure

1. **Maak minimaal twee onafhankelijke accounts.** Gebruik cloud-only accounts in het `*.onmicrosoft.com`-domein; maak ze niet afhankelijk van synchronisatie of federatie vanuit een on-premises omgeving.
2. **Wijs de benodigde noodrol toe.** De Microsoft-richtlijn beschrijft noodaccounts met een permanente Global Administrator-toewijzing. Houd dit privilege strikt beperkt tot deze accounts en registreer de eigenaar en het goedgekeurde gebruik.
3. **Kies sterke, onafhankelijke verificatie.** Microsoft noemt passkeys/FIDO2 als aanbevolen methode en certificaatgebaseerde verificatie als optie wanneer een geschikte PKI aanwezig is. Kies voor de noodaccounts een methode die niet afhankelijk is van dezelfde factor of infrastructuur als de reguliere beheerders.
4. **Controleer Conditional Access.** Voorkom dat een blokkerend beleid de noodaccounts onbedoeld buitensluit. Documenteer elke uitzondering, bescherm de accounts met de gekozen sterke verificatie en toets beleidswijzigingen vooraf.
5. **Beveilig de credentials.** Beperk kennis en toegang tot aangewezen beheerders. Bewaar herstelmiddelen gecontroleerd en gescheiden volgens het organisatiebeleid; zet ze niet in een gedeelde notitie, ticket of script.
6. **Richt detectie in.** Maak gebruik van aanmeld- en auditlogs en een melding voor elke aanmelding met een noodaccount. Een melding is een aanleiding om gebruik direct te valideren, niet een reden om de logregistratie te omzeilen.

## Periodieke test

Plan een terugkerende test en voer die uit met een vooraf aangewezen verantwoordelijke:

- Bevestig dat beide accounts bestaan, actief zijn en de bedoelde rol en verificatiemethode hebben.
- Test aanmelden met de goedgekeurde procedure en vanaf de aangewezen beheerwerkplek.
- Controleer dat de verwachte waarschuwing en auditregistratie zijn aangekomen.
- Bevestig dat de credentials veilig bereikbaar zijn voor bevoegde personen en niet verlopen of automatisch worden opgeschoond.
- Leg datum, resultaat, bevindingen en opvolger vast. Corrigeer een mislukte test voordat een beleidswijziging of grote tenantwijziging wordt vrijgegeven.

## Na gebruik

Leg reden, tijdstip, uitvoerder en uitgevoerde wijzigingen vast. Beoordeel de aanmeld- en auditlogs, herstel de normale beheerroute en roteer of vervang credentials als die tijdens het incident mogelijk zijn blootgesteld. Behandel onverklaard noodaccountgebruik als een beveiligingsincident.

> [!WAARSCHUWING] Een noodaccount is een zeer krachtig account. Gebruik het niet voor dagelijkse beheertaken, en laat een Conditional Access-uitzondering niet ongemerkt meegroeien tot een algemene bypass.

## Veelvoorkomende fouten

- **Slechts één noodaccount aanhouden.** Een account, credential of aanmeldmethode kan zelf onbeschikbaar raken.
- **Accounts synchroniseren of federeren vanuit dezelfde omgeving die kan uitvallen.** De terugval wordt dan afhankelijk van de storing waarvoor ze bedoeld is.
- **De accounts nooit testen.** Een ongebruikte credential kan verlopen, ontoegankelijk zijn of door een beleidswijziging worden geblokkeerd.
- **Meldingen niet opvolgen.** Een aanmelding hoort verklaard en geregistreerd te worden, ook wanneer die door een beheerder is gestart.

## Controle achteraf

De organisatie heeft minimaal twee geteste cloud-only accounts, een gedocumenteerde en afgeschermde credentialprocedure, een gecontroleerde Conditional Access-uitzondering en een werkende melding bij gebruik.

---
id: gelekte-api-sleutel-incidentprocedure
title: Gelekte API-sleutel of applicatiesecret afhandelen
category: security
subcategory: Incidentrespons
description: Beperk misbruik van een gelekte API-sleutel, token of applicatiesecret door de blootstelling te beoordelen, credentials in te trekken en afhankelijkheden gecontroleerd te herstellen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [API, secrets management, logging]
tags: [api key, token, secret, credential, credential leak, rotatie, intrekken, incidentrespons]
related: [gecompromitteerd-account-afhandelen, bewijs-veiligstellen-forensisch, logbeheer-siem-concept, powershell-secrets-credentials, itil-incident-probleem-wijziging]
status: general
source: OWASP Secrets Management Cheat Sheet | https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html | general | 2026-12-01
---
## Doel

Een API-sleutel of applicatiesecret kan toegang geven tot data, cloudresources of productiesystemen. Behandel een waarde als blootgesteld zodra die in een openbare repository, ticket, chat, log, screenshot of onbevoegde omgeving terechtkomt. Een bestand verwijderen of een applicatie herstarten maakt een bestaande credential niet ongeldig.

## Procedure

1. **Registreer de melding zonder de secret te kopiëren.** Noteer waar en wanneer de blootstelling is ontdekt, welk systeem of account erbij hoort en wie eigenaar is. Plaats de waarde zelf niet in het incidentticket of vervolgcommunicatie.
2. **Beoordeel bereik en urgentie.** Bepaal welk systeem de credential uitgeeft, welke rechten en omgevingen eraan gekoppeld zijn, waar de waarde mogelijk terechtkwam en welke diensten ervan afhankelijk zijn. Betrek de security- en service-eigenaar; escaleer direct bij productie-, beheer- of persoonsgegevensrisico.
3. **Bewaar bruikbaar bewijs.** Leg URL, repository, commit of loglocatie en tijdstippen vast volgens de incidentprocedure. Beperk toegang tot het bewijs en vermijd het verspreiden van de secret in screenshots of exports.
4. **Trek de blootgestelde waarde in.** Gebruik de beheerdersprocedure van het uitgevende platform om de sleutel of token ongeldig te maken. Alleen het geheim uit de bron verwijderen, een deployment herstarten of de repository privé maken trekt de credential niet in.
5. **Maak een vervangende credential met minimale rechten.** Genereer of vraag een nieuwe waarde aan via de goedgekeurde secrets-oplossing. Vermijd opname in broncode, shellgeschiedenis, commandoregels en onbeschermde configuratiebestanden.
6. **Werk afhankelijke diensten bij.** Migreer de consumers gecontroleerd, valideer verbindingen en foutmeldingen en verwijder daarna de oude waarde uit configuraties. Bij een dienst met kritieke beschikbaarheid kan een korte gecontroleerde overlap nodig zijn; houd die zo kort mogelijk en trek de oude waarde definitief in.
7. **Onderzoek gebruik en misbruik.** Controleer beschikbare audit- en toegangslogs vanaf het vroegst bekende blootstellingstijdstip. Zoek naar onbekende aanroepen, bronlocaties, gewijzigde rechten en aangemaakte credentials. Bewaar relevante logs volgens het incident- en bewaarbeleid.
8. **Beperk herhaalde blootstelling.** Verwijder de waarde uit actieve configuraties, logs of tickets waar dat veilig kan en volg het organisatieproces voor het opruimen van repositoryhistorie. Geschiedenis opruimen vervangt nooit intrekking en rotatie.
9. **Sluit af met eigenaarschap.** Registreer oorzaak, getroffen consumers, intrekking, herstel, monitoring en vervolgmaatregelen. Wijs een eigenaar toe voor het voorkomen van dezelfde blootstellingsroute.

## Beslispunten

- **Sleutel is niet meer te vinden in de bron:** behandel hem toch als actief totdat de issuer bevestigt dat hij is ingetrokken of verlopen.
- **Vervanging kan niet meteen zonder grote storing:** overleg direct met de service-eigenaar over een kort rotatievenster; houd de oude waarde onder verscherpte bewaking en beperk de rechten waar dat mogelijk is.
- **Gebruik is onbevoegd of omvang onbekend:** houd het incident open, escaleer naar security en volg de procedures voor datalekken of wettelijke melding die voor de organisatie gelden.

> [!WAARSCHUWING] Een secret uit Git verwijderen of de applicatie opnieuw starten blokkeert geen aanvaller die de waarde al heeft gekopieerd. Trek de credential in bij het systeem dat haar accepteert.

## Veelvoorkomende fouten

- De secret in het ticket, een chatbericht of een commando plakken om te laten zien welke waarde is gelekt.
- Eerst repositoryhistorie herschrijven en pas daarna de sleutel intrekken.
- Alleen de hoofdapplicatie bijwerken en vergeten dat CI-jobs, testomgevingen, scripts of integraties dezelfde credential gebruiken.
- Een nieuwe sleutel met dezelfde ruime rechten aanmaken zonder eigenaar, doel of vervaldatum vast te leggen.

## Controle achteraf

De blootgestelde waarde is ingetrokken, consumers gebruiken de vervanger uit een goedgekeurde opslagplaats, logonderzoek en impactbeoordeling zijn vastgelegd, en er is een eigenaar voor resterende acties.

---
id: powershell-authenticode-script-ondertekenen
title: PowerShell-scripts ondertekenen en handtekeningen controleren
category: automatisering
subcategory: Codeondertekening
description: Onderteken PowerShell-scripts met een goedgekeurd code-ondertekeningscertificaat en controleer de handtekening voordat je scripts distribueert.
kind: procedure
platform: Windows PowerShell en PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, Authenticode, PKI]
tags: [PowerShell, script, Authenticode, code signing, codeondertekening, certificaat, integriteit, execution policy]
related: [powershell-basis, powershell-secrets-credentials, git-basis-versiebeheer-scripts, ci-cd-github-actions-basis, pki-certificaten-uitleg]
status: general
source: Microsoft Learn - Set-AuthenticodeSignature | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.security/set-authenticodesignature?view=powershell-7.5 | official | 2026-12-01
source: Microsoft Learn - Get-AuthenticodeSignature | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.security/get-authenticodesignature?view=powershell-7.5 | official | 2026-12-01
source: Microsoft Learn - about_Execution_Policies | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_execution_policies?view=powershell-7.5 | official | 2026-12-01
---
## Doel

Authenticode voegt een digitale handtekening toe aan een scriptbestand. De ontvanger kan daarmee controleren of het bestand sinds ondertekening gewijzigd is en welk certificaat ervoor is gebruikt. Een handtekening bewijst op zichzelf niet dat het script veilig of correct is; beoordeel de herkomst en inhoud nog steeds.

Gebruik een code-ondertekeningscertificaat dat door de organisatie is uitgegeven of expliciet is goedgekeurd. Dit artikel laat geen certificaat aanmaken of vertrouwen toevoegen: beheer die stappen via de PKI- of endpointbeheerder.

## Certificaat controleren

Zoek een code-ondertekeningscertificaat in de persoonlijke certificaatstore van de huidige gebruiker. De certificaatprovider filtert met `-CodeSigningCert` op certificaten die codeondertekening ondersteunen en een private key hebben.

```powershell safe
$certificaat = Get-ChildItem Cert:\CurrentUser\My -CodeSigningCert |
    Select-Object -First 1

$certificaat | Select-Object Subject, NotAfter, HasPrivateKey
```

Controleer de uitgever, geldigheid, private key en goedkeuring volgens het organisatiebeleid. Kies bij meerdere resultaten expliciet het juiste certificaat; selecteer niet willekeurig het eerste certificaat in een productieproces.

## Script ondertekenen

Ondertekenen wijzigt het scriptbestand. Controleer daarom eerst dat de juiste versie uit versiebeheer is opgehaald en gereviewd.

```powershell change
Set-AuthenticodeSignature -FilePath '.\Beheer.ps1' -Certificate $certificaat
```

Bewaar het ondertekende bestand daarna als de exacte release-artifact die wordt gedistribueerd. Een inhoudelijke wijziging na ondertekening maakt de handtekening ongeldig; onderteken de definitieve versie opnieuw.

## Handtekening controleren

```powershell safe
Get-AuthenticodeSignature -FilePath '.\Beheer.ps1' |
    Select-Object Path, Status, StatusMessage,
        @{ Name = 'Ondertekenaar'; Expression = { $_.SignerCertificate.Subject } }
```

Beoordeel de status en het certificaat tegen het verwachte beleid. Een geldige handtekening is alleen voldoende wanneer de ondertekenaar vertrouwd en bevoegd is om deze code te publiceren. Als status of identiteit onverwacht is, distribueer het bestand niet voordat de oorzaak is onderzocht.

## Verificatie en distributie

1. Onderteken pas na review en test van de exacte releaseversie.
2. Controleer de handtekening opnieuw op de distributie-artifact en op een representatieve doelcomputer.
3. Beperk toegang tot de private key en het ondertekenproces; laat de private key niet in broncode, scripts of de buildlog terechtkomen.
4. Leg vast welk certificaat en welke release zijn gebruikt en wie de release heeft goedgekeurd.
5. Beheer certificaatvernieuwing en intrekking via de organisatieprocedure.

> [!INFO] De PowerShell-uitvoeringsbeleidinstelling is geen beveiligingsgrens tegen een kwaadwillende gebruiker. Gebruik ondertekening als integriteits- en herkomstcontrole binnen een breder toegangs- en distributiebeleid.

## Veelvoorkomende fouten

- **`$certificaat` is leeg of niet geschikt.** Controleer of de store een geldig code-ondertekeningscertificaat met private key bevat en vraag de PKI-eigenaar om hulp.
- **Status is `NotTrusted` of anders dan verwacht.** Controleer certificaatketen en doelcomputervertrouwen via de beheerprocedure; verlaag het beleid niet om de fout te verbergen.
- **Handtekening wordt ongeldig na een wijziging.** Onderteken pas na de laatste wijziging en herhaal de verificatie op het exacte bestand dat wordt uitgerold.

## Controle achteraf

De release is gereviewd, met het goedgekeurde certificaat ondertekend, op de doelomgeving gecontroleerd en zonder private key of secrets in de logs gedistribueerd.

---
id: powershell-pester-beheerscripts-testen
title: Beheerscripts testen met Pester
category: automatisering
subcategory: Testen
description: Test PowerShell-functies en beheerscripts met Pester zodat verwachte invoer, uitkomsten en foutgevallen reproduceerbaar gecontroleerd worden.
kind: procedure
platform: PowerShell met Pester 6
difficulty: gemiddeld
tech: [PowerShell, Pester, CI/CD]
tags: [PowerShell, Pester, testen, unit test, beheerscript, mocking, CI/CD, regressie]
related: [powershell-basis, powershell-foutafhandeling-try-catch, exitcodes-foutafhandeling, ci-cd-github-actions-basis, git-basis-versiebeheer-scripts]
status: general
source: Pester Documentation - Quick Start | https://pester.dev/docs/quick-start/ | official | 2026-12-01
---
## Doel

Met Pester leg je verwachte werking vast in herhaalbare tests voor PowerShell-functies, modules en scripts. Tests helpen een regressie te vinden voordat een beheeractie een account, service of productieomgeving wijzigt.

Dit voorbeeld gebruikt de `Should-*`-assertiesyntaxis van Pester 6. De oude `Should -Be`-vorm wordt ook ondersteund, maar kan door testconfiguratie zijn uitgeschakeld. Controleer welke Pester-versie de ontwikkelmachine en CI-runner gebruiken.

## Maak een kleine, zuivere functie

Houd beslislogica waar mogelijk los van externe wijzigingen. Zo kun je die logica testen zonder accounts, bestanden of services aan te passen.

```powershell safe
function Get-AccountStatusLabel {
    param([bool] $Enabled)

    if ($Enabled) {
        return 'Actief'
    }

    return 'Uitgeschakeld'
}
```

## Schrijf een testbestand

Pester herkent testbestanden met de naamconventie `*.Tests.ps1`. Plaats de test naast de functie of module die je test.

```powershell safe
BeforeAll {
    . "$PSScriptRoot\Get-AccountStatusLabel.ps1"
}

Describe 'Get-AccountStatusLabel' {
    It 'geeft Actief terug voor een ingeschakeld account' {
        Get-AccountStatusLabel -Enabled $true | Should-Be 'Actief'
    }

    It 'geeft Uitgeschakeld terug voor een uitgeschakeld account' {
        Get-AccountStatusLabel -Enabled $false | Should-Be 'Uitgeschakeld'
    }
}
```

## Tests uitvoeren

```powershell safe
Invoke-Pester -Path '.\Get-AccountStatusLabel.Tests.ps1' -Output Detailed
```

Een geslaagde run betekent dat de assertions in dit bestand slagen. Het bewijst niet dat een script veilig is voor iedere productieomgeving; voeg tests toe voor relevante foutgevallen en review de productieactie apart.

## Teststrategie voor beheerscripts

1. Test normale invoer, lege of ontbrekende waarden en foutieve invoer.
2. Test dat foutgevallen een duidelijke fout opleveren of veilig worden afgehandeld.
3. Scheid gegevens verzamelen en beslissen van de uiteindelijke wijziging, zodat je de logica zonder beheerdersrechten kunt testen.
4. Mock of vervang externe afhankelijkheden wanneer de test anders een echte API, directory, database of service zou wijzigen.
5. Gebruik testaccounts en geïsoleerde omgevingen voor integratietests; voer nooit een muterende test tegen productie uit.
6. Laat tests lokaal en in CI draaien. Bewaar de testuitkomst, maar plaats geen secrets of persoonsgegevens in testoutput.

## Veelvoorkomende fouten

- **Testbestand wordt niet gevonden.** Controleer de naamconventie `*.Tests.ps1` en het pad naar `Invoke-Pester`.
- **De test werkt alleen in een bestaande shell.** Laad de functie of module in `BeforeAll` zodat elke teststart dezelfde beginsituatie heeft.
- **Tests wijzigen echte systemen.** Vervang externe acties door mocks of test doubles en houd integratietests geïsoleerd.
- **Een test controleert alleen dat er geen fout optrad.** Controleer ook de relevante waarde, status of aanroep.

## Controle achteraf

De testbestanden worden gevonden, iedere verwachte en foutieve invoer heeft een assertion, externe wijzigingen zijn geïsoleerd en dezelfde tests draaien op de ontwikkelmachine en CI-runner.

---
id: linux-chrony-tijdssynchronisatie-diagnose
title: Linux-tijdssynchronisatie met chrony controleren en troubleshooten
category: linux
subcategory: Tijdbeheer
description: Controleer met chronyc of een Linux-host een geldige tijdbron gebruikt en onderzoek afwijkingen voordat je configuratie of tijd wijzigt.
kind: troubleshooting
platform: Linux-systemen met chrony
difficulty: gemiddeld
tech: [Linux, chrony, NTP]
tags: [Linux, tijd, NTP, chrony, chronyd, clock drift, tijdsbron, synchronisatie]
related: [linux-systemctl-journalctl, linux-troubleshooting-logs, linux-netwerk-ip-ss-netplan, windows-time-w32tm-ntp-domein, cisco-logging-klok-ntp]
status: general
source: chrony - chronyc command reference | https://chrony-project.org/doc/latest/chronyc.html | official | 2026-12-01
---
## Doel

Een verkeerde systeemklok kan TLS-validatie, logcorrelatie, Kerberos en geplande taken verstoren. Op Linux-systemen die `chrony` gebruiken, toont `chronyc` welke bronnen de daemon ziet en hoe de lokale klok wordt bijgehouden.

De commando's hieronder zijn alleen-lezen metingen. Distributies verschillen in pakketnaam, service-unit, configuratiepad en standaardtijdbronnen. Dit artikel schrijft daarom geen distributie-onafhankelijke wijziging aan de `chrony`-configuratie voor.

## Status en bronnen controleren

Toon de huidige synchronisatiestatus:

```bash safe
chronyc tracking
```

Toon de bekende en geselecteerde tijdbronnen:

```bash safe
chronyc sources -v
```

Vergelijk de uitvoer op meerdere momenten. Let op of een bron geselecteerd wordt, of de bron bereikbaar blijft en of de gerapporteerde offset stabiel is. De exacte kolommen en tekens worden in de `chronyc`-handleiding beschreven; interpreteer ze met de versie die op de host is geïnstalleerd.

## Diagnosepad

1. **Is chrony de actieve tijdsynchronisatiedienst?** Controleer de lokale standaard voor de gebruikte distributie. Draai niet tegelijk meerdere tijdsynchronisatiediensten zonder dat dit door de distributie of het platformontwerp wordt ondersteund.
2. **Wordt een bron weergegeven?** Zo niet, controleer de ingestelde bron, naamresolutie en bereikbaarheid van de tijdserver.
3. **Is een bron bruikbaar en geselecteerd?** Als alle bronnen onbereikbaar of ongeschikt zijn, controleer netwerkpad en UDP-verkeer voor NTP volgens het netwerkbeleid.
4. **Is er een consistente afwijking?** Vergelijk offset en bronstatus op herhaalde metingen. Een plotselinge sprong kan wijzen op een onjuiste bron, VM-hostklok of handmatige tijdwijziging.
5. **Is alleen de lokale tijdzone verkeerd?** Tijdsynchronisatie werkt met een tijdreferentie; de tijdzonepresentatie is een afzonderlijke instelling. Los een tijdzoneprobleem niet op door de klok handmatig te verschuiven.
6. **Pas pas na diagnose de configuratie aan.** Volg de documentatie van de distributie en de eigenaar van de tijdbronnen. Leg huidige waarden vast en wijzig alleen de bedoelde instelling.

## Veelvoorkomende fouten

- **Geen bronnen zichtbaar.** Controleer eerst netwerk- en DNS-bereikbaarheid en of de lokale configuratie bronnen bevat.
- **Bronnen bestaan, maar er wordt niet gesynchroniseerd.** Controleer bereikbaarheid, status en herhaalde `tracking`- en `sources`-uitvoer; pas geen drempels aan zonder de tijdbronbeheerder.
- **Logs lijken uren te verschillen.** Controleer of het verschil door UTC/tijdzonepresentatie komt voordat je de systeemklok verandert.
- **Handmatig `date` of een andere clock-setter gebruiken terwijl chrony actief is.** Dit kan metingen verstoren en problemen maskeren; gebruik de ingestelde synchronisatiedienst.

## Controle achteraf

Herhaal `chronyc tracking` en `chronyc sources -v`, controleer dat een verwachte bron bruikbaar blijft en verifieer dat systemen die afhankelijk zijn van correcte tijd weer normaal functioneren.

> [!VERIFIEER] De namen en locatie van de chrony-service en de configuratie verschillen per distributie. Controleer die op de betreffende Linux-versie voordat je een service of configuratie wijzigt.

---
id: linux-selinux-avc-diagnosepad
title: SELinux-toegangsweigeringen (AVC) onderzoeken op RHEL
category: linux
subcategory: Beveiliging en troubleshooting
description: Onderzoek een SELinux-blokkade aan de hand van auditmeldingen en bestandlabels voordat je beleid of labels aanpast.
kind: troubleshooting
platform: Red Hat Enterprise Linux 9
difficulty: gevorderd
tech: [Linux, SELinux, auditd]
tags: [SELinux, AVC, auditd, ausearch, file context, restorecon, RHEL, toegangsweigering]
related: [linux-apparmor-selinux-basis, linux-auditd-beveiligingslogs, linux-troubleshooting-logs, linux-systemctl-journalctl, linux-permissies-chmod-chown]
status: official
source: Red Hat Documentation - Troubleshooting problems related to SELinux | https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/using_selinux/troubleshooting-problems-related-to-selinux_using-selinux | official | 2026-12-01
---
## Doel

Een service kan door SELinux worden geweigerd terwijl de gewone Unix-rechten er correct uitzien. Op Red Hat Enterprise Linux 9 vind je relevante meldingen meestal in de auditlog. Beoordeel de melding en het verwachte beveiligingsbeleid voordat je een label of policy wijzigt.

Deze stappen zijn RHEL 9-specifiek. Andere distributies kunnen andere tools, pakketnamen of auditconfiguratie gebruiken.

## Diagnosepad

1. **Leg de fout en tijd vast.** Noteer welke service, actie en bestandspad faalden en op welk tijdstip. Bevestig eerst dat het probleem reproduceerbaar is.
2. **Controleer de SELinux-modus en context.** Vergelijk de huidige modus en de zichtbare labels met de verwachte context voor die service en dat pad.

```bash safe
getenforce
ls -Z /pad/naar/bestand
```

3. **Zoek recente AVC-meldingen.** Voer de door Red Hat gedocumenteerde query uit en koppel de melding aan de tijd en het proces van de mislukte actie.

```bash safe
ausearch -m AVC,USER_AVC,SELINUX_ERR,USER_SELINUX_ERR -ts recent
```

4. **Controleer of het label afwijkt van de standaard.** Kijk of het pad is verplaatst of handmatig gelabeld. Vergelijk met de standaardcontext voor de bedoelde service en locatie.
5. **Herstel alleen een aantoonbaar verkeerd standaardlabel.** `restorecon` past het standaardlabel toe; dat is een wijziging. Controleer vooraf of dit pad geen bewust ingestelde aangepaste context nodig heeft.
6. **Voor een legitiem aangepast pad:** bepaal eerst de juiste SELinux-context uit de officiële documentatie van de toepassing en distributie. Maak een aangepaste file-context regel permanent met de door de beheerder goedgekeurde procedure en pas die daarna toe.
7. **Herhaal de oorspronkelijke actie en controleer de auditlog.** Bevestig dat de verwachte toegang werkt en dat er geen nieuwe weigering of ruimere onbedoelde toegang is ontstaan.

## Verander SELinux-beleid niet blind

Een AVC-melding is bewijs om te onderzoeken, niet automatisch bewijs dat SELinux moet worden uitgezet. Zet SELinux niet blijvend in permissive mode en genereer niet zonder review een allow-policy uit een ruwe auditlog. Een dergelijke regel kan ook ongewenst gedrag toestaan.

> [!WAARSCHUWING] Gebruik `restorecon` alleen nadat je het verwachte label hebt vastgesteld. Het herstelt de standaardcontext voor een pad en kan een bewuste aangepaste context vervangen.

## Veelvoorkomende fouten

- **Alleen `chmod` of `chown` aanpassen.** SELinux-labels vormen een aparte controlelaag; ruimere Unix-rechten lossen een SELinux-blokkade niet op.
- **De auditregel los lezen van de fouttijd.** Koppel tijdstip, proces, bron- en doelcontext aan de actie die werkelijk faalde.
- **`audit2allow`-advies direct toepassen.** Laat een security- of SELinux-beheerder beoordelen of de gevraagde toegang bij het ontwerp hoort.
- **Een handmatig label gebruiken zonder permanente contextregel.** Een later labelherstel kan de handmatige wijziging overschrijven.

## Controle achteraf

De oorzaak is gekoppeld aan een specifieke AVC-melding, de wijziging is beperkt tot het bedoelde pad of beleid, de service werkt en de auditlog toont geen onverwachte nieuwe toegang.

---
id: postgresql-vacuum-autovacuum-onderhoud
title: PostgreSQL VACUUM en autovacuum controleren en onderhouden
category: applicaties-databases
subcategory: PostgreSQL
description: Begrijp waarom PostgreSQL vacuuming nodig heeft, controleer autovacuum-activiteit en voer alleen gerichte onderhoudsacties uit.
kind: procedure
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, SQL, VACUUM, autovacuum]
tags: [PostgreSQL, VACUUM, ANALYZE, autovacuum, dead tuples, onderhoud, transaction ID wraparound]
related: [postgresql-psql-basis, postgresql-back-up-pg-dump-restore, postgresql-rollen-rechten-pg-hba, sql-explain-query-performance, database-replicatie-ha-concept]
status: official
source: PostgreSQL Documentation - Routine Vacuuming | https://www.postgresql.org/docs/current/routine-vacuuming.html | official | 2026-12-01
---
## Doel

PostgreSQL bewaart bij updates en deletes oude rijversies totdat vacuuming ze kan opruimen. Routine-vacuuming helpt ruimte hergebruiken, statistieken voor de queryplanner bijwerken en problemen door zeer oude transaction-ID's voorkomen. Autovacuum voert dit werk doorgaans automatisch uit.

Deze procedure geldt voor PostgreSQL. Controleer de handleiding die bij de servermajorversie hoort voordat je instellingen wijzigt.

## Autovacuum-activiteit bekijken

De volgende query toont per tabel schattingen van dode rijen en tijdstippen van recente automatische acties:

```sql safe
SELECT schemaname, relname, n_dead_tup,
       last_autovacuum, last_autoanalyze
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC
LIMIT 20;
```

`n_dead_tup` is een statistische schatting, geen exacte telling. Gebruik de uitkomst als aanwijzing en bekijk ook de activiteit, workload, logboeken en ruimteontwikkeling. Een lege `last_autovacuum`-waarde betekent op zichzelf niet dat er een fout is; een tabel kan weinig activiteit hebben of nog geen automatische run hebben gehad.

## Gerichte routine-vacuuming

Voer standaard `VACUUM` alleen uit op een doelbewust gekozen tabel wanneer de monitoring en het onderhoudsplan daar aanleiding voor geven. `ANALYZE` werkt plannerstatistieken bij.

```sql change
VACUUM (ANALYZE) public.bestellingen;
```

Dit is een onderhoudsactie. Plan handmatige runs zorgvuldig op drukke systemen en volg de activiteit en belasting. Voor normale werking is het doel doorgaans dat routine-vacuuming tijdig draait, niet dat iedere tabel voortdurend tot de minimaal mogelijke bestandsgrootte wordt teruggebracht.

## Waarom `VACUUM FULL` geen standaardoplossing is

`VACUUM FULL` herschrijft een tabel om ruimte aan het besturingssysteem terug te geven. Dit kan langdurige blokkering en extra schijfruimte vergen. De PostgreSQL-documentatie adviseert reguliere standaard-vacuuming als normale aanpak en waarschuwt dat autovacuum zelf geen `VACUUM FULL` uitvoert. Gebruik `VACUUM FULL` alleen na een afzonderlijke impactbeoordeling, voldoende vrije ruimte en een passend onderhoudsvenster.

## Diagnosepad bij achterstallig vacuum

1. Controleer of autovacuum is ingeschakeld en of de betrokken database en tabellen binnen het verwachte beheer vallen.
2. Bekijk recente vacuum- en analyze-tijdstippen, dode-rijschattingen, actieve transacties, logboeken en opslagtrend.
3. Controleer of een langlopende transactie het opruimen van oude rijversies verhindert.
4. Voer niet direct een volledige tabelrewrite uit. Bepaal eerst of een gerichte `VACUUM`, bijgewerkte statistieken of een capaciteits- of workloadwijziging nodig is.
5. Als waarschuwingen op transaction-ID-wraparound verschijnen of writes geblokkeerd raken, escaleer naar de PostgreSQL-beheerder en volg de officiële herstelprocedure voor de gebruikte versie.

## Veelvoorkomende fouten

- **Autovacuum uitschakelen om CPU-belasting te verminderen.** Daarmee kan achterstallig opruimwerk en wraparound-risico toenemen.
- **`VACUUM FULL` plannen als vaste dagelijkse taak.** Het is geen vervanging voor normaal autovacuum en kan extra blokkering en I/O veroorzaken.
- **`n_dead_tup` als exacte maat gebruiken.** Het is een schatting; interpreteer de waarde samen met andere signalen.
- **Denken dat vacuuming automatisch databasebestanden kleiner maakt.** Gewone `VACUUM` maakt ruimte doorgaans opnieuw beschikbaar binnen de database; daarvoor hoeft het bestand niet aan het OS te krimpen.

## Controle achteraf

Controleer opnieuw de statistieken en logs, bevestig dat de onderhoudsactie is afgerond en bewaak querygedrag en opslag. Documenteer handmatige runs en beoordeel terugkerende achterstanden als capaciteits- of configuratieprobleem.

---
id: sql-server-dbcc-checkdb-integriteitscontrole
title: SQL Server-database-integriteit controleren met DBCC CHECKDB
category: applicaties-databases
subcategory: SQL Server
description: Plan een integriteitscontrole met DBCC CHECKDB, beoordeel meldingen en kies herstel via een geldige back-up voordat je repair-opties overweegt.
kind: procedure
platform: Microsoft SQL Server
difficulty: gevorderd
tech: [SQL Server, T-SQL, DBCC]
tags: [SQL Server, DBCC CHECKDB, database-integriteit, corruptie, consistency check, herstel, back-up]
related: [sqlcmd-sql-server-beheer, sql-backup-restore, backup-testen-hersteltest-draaiboek, database-schemawijzigingen-procedure, sql-transacties-indexen]
status: official
source: Microsoft Learn - DBCC CHECKDB (Transact-SQL) | https://learn.microsoft.com/en-us/sql/t-sql/database-console-commands/dbcc-checkdb-transact-sql?view=sql-server-ver17 | official | 2026-12-01
---
## Doel

`DBCC CHECKDB` controleert de logische en fysieke integriteit van databaseobjecten in SQL Server. Neem de controle op in het onderhoudsplan en bewaak de benodigde serverbelasting, uitvoertijd en ruimte.

## Voorbereiden

1. Kies de bedoelde SQL Server-instance en database expliciet.
2. Controleer dat een recente, bruikbare back-up beschikbaar is en dat herstel daarvan is geoefend.
3. Plan de controle rekening houdend met de grootte van de database, de belasting en beschikbare ruimte voor de interne controleactiviteiten.
4. Gebruik een account met de door Microsoft gedocumenteerde rechten voor `DBCC CHECKDB`; geef daarvoor niet meer toegang dan nodig.
5. Noteer starttijd en database-identiteit zodat de meldingen aan de juiste run zijn te koppelen.

## Integriteitscontrole uitvoeren

Voorbeeld voor een database `ApplicatieDB`:

```sql safe
DBCC CHECKDB (N'ApplicatieDB');
```

De controle leest databasepagina's en kan bij een grote database merkbare I/O en CPU gebruiken. Voer de opdracht daarom uit volgens het onderhoudsvenster en monitoringplan. Lees alle resultaatmeldingen; een geslaagde run hoort geen gemelde consistency- of allocationfouten te bevatten.

## Melding met fouten afhandelen

1. Bewaar de volledige uitvoer en relevante SQL Server error-logmeldingen. Noteer database, tijdstip, foutnummers en getroffen objecten.
2. Meld de bevinding direct aan de databasebeheerder en volg het incident- en herstelproces. Voer geen reparatiecommando uit als eerste reactie.
3. Microsoft adviseert bij gemelde fouten herstel vanaf een databaseback-up boven het starten van `REPAIR_*`-opties. Bepaal met de DBA welk herstelpunt en welke herstelroute de minste gegevensverlies opleveren.
4. Wanneer geen bruikbare back-up bestaat, laat de DBA de Microsoft-richtlijn voor de specifieke fout en reparatieoptie beoordelen. Sommige opties, waaronder `REPAIR_ALLOW_DATA_LOSS`, kunnen gegevens verwijderen.
5. Na herstel of een goedgekeurde reparatie: voer de integriteitscontrole opnieuw uit en controleer ook relevante constraints en applicatiegedrag.

> [!GEVAAR] Gebruik `REPAIR_ALLOW_DATA_LOSS` niet als routinematige oplossing. Microsoft waarschuwt dat de optie pagina's en dus gegevens kan verwijderen; herstel uit een bekende goede back-up is de aanbevolen eerste keuze.

## Veelvoorkomende fouten

- **Alleen controleren of de opdracht gestart is.** De diagnostische resultaatmeldingen bepalen of de controle geslaagd is.
- **`REPAIR_ALLOW_DATA_LOSS` gebruiken zonder back-up of review.** Dit kan gegevensverlies veroorzaken en maakt diagnose achteraf moeilijker.
- **Controle plannen zonder resource-impact te beoordelen.** Een integriteitscontrole kan merkbare belasting veroorzaken op grote of drukke databases.
- **Geen hersteltest beschikbaar hebben.** Een back-up waarvan herstel niet is aangetoond, is geen bewezen herstelroute.

## Controle achteraf

Bewaar het resultaat en de duur, registreer eventuele incidenten of herstelacties en bevestig dat de geplande volgende integriteitscontrole en back-upcontrole zijn ingepland.
