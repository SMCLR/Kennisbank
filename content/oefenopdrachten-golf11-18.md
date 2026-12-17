---
id: oefen-virt-vmotion
title: Oefenopdracht: Een draaiende VM verplaatsen met vMotion en de beschikbaarheid testen
category: oefenopdrachten
subcategory: vmware
description: Een VM wordt live gemigreerd terwijl een continue ping de onderbreking meet.
kind: template
platform: VMware vSphere (vCenter, twee ESXi-hosts)
difficulty: gemiddeld
tech: [VMware vSphere, vMotion, PowerCLI]
tags: [oefenopdracht, vmotion, migratie, vsphere, beschikbaarheid, ping]
wp: [B1-K1-W2]
status: general
source: VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je verplaatst een draaiende VM van de ene ESXi-host naar de andere en meet met een ping hoeveel verkeer er verloren gaat. Zo ervaar je wat vMotion wel en niet verstoort.

## Voorbereiding

Je hebt een vCenter met twee ESXi-hosts in dezelfde cluster of hetzelfde datacenter, gedeelde opslag voor de VM en op beide hosts een VMkernel-adapter waarop vMotion is ingeschakeld. De CPU's van de hosts moeten compatibel zijn. Kies een testVM met een IP-adres dat je kunt pingen, bijvoorbeeld `vm01`.

## Opdracht

1. Controleer op welke host `vm01` nu draait en of vMotion op beide hosts is ingeschakeld.
2. Start op je beheerwerkplek een continue ping naar de VM en laat die doorlopen.
3. Verplaats de draaiende VM naar de andere host.
4. Tel in de pinguitvoer hoeveel pakketten ontbreken, en noteer de nieuwe host.
5. Verplaats de VM terug en vergelijk de uitkomst.

## Voorbeeldcommando's

```powershell safe
Connect-VIServer -Server vcenter.lab.local
Get-VM vm01 | Select-Object Name, VMHost, PowerState
Get-VMHostNetworkAdapter -VMHost esx01.lab.local -VMKernel | Select-Object Name, IP, VMotionEnabled
```

```text safe
ping -t 192.168.10.50
```

```powershell change
Move-VM -VM vm01 -Destination (Get-VMHost esx02.lab.local)
```

Verloopt de migratie niet, kijk dan in vCenter bij de taken en gebeurtenissen. Veelvoorkomende oorzaken zijn een ontbrekende vMotion-adapter, een andere portgroep op de doelhost of een CD-ISO die aan de VM hangt vanaf lokale opslag.

## Controle achteraf

- `Get-VM vm01` toont na afloop een andere waarde bij `VMHost`.
- De ping loopt door; je verliest hooguit een of twee pakketten.
- Je kunt in twee zinnen uitleggen waarom de VM draaide zonder herstart.
- De VM staat weer op de oorspronkelijke host.

---
id: oefen-virt-resource-pool
title: Oefenopdracht: Reserveringen en shares instellen met een resource pool
category: oefenopdrachten
subcategory: vmware
description: Productie- en test-VM's krijgen via resource pools een verschillende prioriteit.
kind: template
platform: VMware vSphere (vCenter, cluster)
difficulty: gemiddeld
tech: [VMware vSphere, Resource pool, PowerCLI]
tags: [oefenopdracht, resource-pool, shares, reservering, cpu, geheugen]
wp: [B1-K1-W2]
status: general
source: VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je verdeelt de capaciteit van een cluster tussen productie en test met resource pools. Je leert het verschil tussen een reservering (gegarandeerd) en shares (verhouding bij schaarste).

## Voorbereiding

Je hebt een vCenter met een cluster waarop DRS is ingeschakeld; zonder DRS zijn resource pools op clusterniveau niet beschikbaar. Je hebt minstens twee testVM's, bijvoorbeeld `prod-vm01` en `test-vm01`.

## Opdracht

1. Maak een pool `Productie` met hoge shares en een reservering van 2000 MHz CPU en 4 GB geheugen.
2. Maak een pool `Test` met lage shares en zonder reservering.
3. Verplaats `prod-vm01` naar `Productie` en `test-vm01` naar `Test`.
4. Controleer de instellingen per pool.
5. Leg schriftelijk uit wat er gebeurt als het cluster te weinig CPU heeft.

## Voorbeeldcommando's

```powershell change
$cluster = Get-Cluster -Name Lab
New-ResourcePool -Location $cluster -Name Productie -CpuSharesLevel High -MemSharesLevel High -CpuReservationMhz 2000 -MemReservationGB 4
New-ResourcePool -Location $cluster -Name Test -CpuSharesLevel Low -MemSharesLevel Low
Move-VM -VM prod-vm01 -Destination (Get-ResourcePool -Name Productie)
Move-VM -VM test-vm01 -Destination (Get-ResourcePool -Name Test)
```

```powershell safe
Get-ResourcePool -Name Productie, Test | Select-Object Name, CpuSharesLevel, MemSharesLevel, CpuReservationMHz, MemReservationGB
Get-VM prod-vm01, test-vm01 | Select-Object Name, ResourcePool
```

Shares doen alleen iets bij schaarste: is er genoeg capaciteit, dan krijgt elke VM wat hij vraagt. Een reservering is wel altijd gegarandeerd en wordt van de beschikbare ruimte afgetrokken, ook als de VM niets gebruikt.

## Opruimen

Verplaats de VM's eerst terug naar de bovenliggende pool. Het verwijderen van een pool kan ook de VM's erin raken als je dit niet doet.

```powershell danger
Remove-ResourcePool -ResourcePool (Get-ResourcePool -Name Test), (Get-ResourcePool -Name Productie)
```

## Controle achteraf

- Beide pools tonen de ingestelde shares en reserveringen.
- Elke VM staat in de juiste pool.
- Je kunt uitleggen waarom een reservering van 4 GB invloed heeft op het aantal VM's dat je nog kunt starten.

---
id: oefen-virt-proxmox-lxc
title: Oefenopdracht: Een LXC-container aanmaken en beheren in Proxmox VE
category: oefenopdrachten
subcategory: proxmox
description: Een container wordt vanuit een template gemaakt en vergeleken met een volledige VM.
kind: template
platform: Proxmox VE
difficulty: beginner
tech: [Proxmox VE, LXC, pct]
tags: [oefenopdracht, proxmox, lxc, container, template, pct]
wp: [B1-K1-W2]
status: general
source: Proxmox VE documentatie | https://pve.proxmox.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je maakt een LXC-container op een Proxmox-host, beheert hem met `pct` en ziet het verschil met een volledige VM: een container deelt de kernel van de host en start daardoor in seconden.

## Voorbereiding

Je hebt een Proxmox VE-host met internettoegang en vrije ruimte op een opslag die containers ondersteunt, zoals `local-lvm`. Je werkt als root in de shell van de host. ID 200 moet vrij zijn.

## Opdracht

1. Ververs de templatelijst en download een Linux-template.
2. Maak een ongeprivilegieerde container met 512 MB geheugen en 1 CPU-kern.
3. Start de container en open er een shell in.
4. Bekijk het besturingssysteem, het geheugen en het IP-adres binnen de container.
5. Vergelijk het geheugengebruik en de opstarttijd met een bestaande VM.

## Voorbeeldcommando's

```bash change
pveam update
pveam available --section system
pveam download local <template-bestand>
pct create 200 local:vztmpl/<template-bestand> --hostname ct01 --memory 512 --cores 1 --rootfs local-lvm:4 --net0 name=eth0,bridge=vmbr0,ip=dhcp --unprivileged 1
pct start 200
```

Vul `<template-bestand>` in met de bestandsnaam uit de uitvoer van `pveam available`.

```bash safe
pct list
pct config 200
pct exec 200 -- cat /etc/os-release
pct exec 200 -- ip -4 addr show eth0
```

Met `pct enter 200` krijg je een shell in de container. Stoppen doe je met `pct shutdown 200`.

## Opruimen

Het volgende commando verwijdert de container en zijn schijf. Stop de container eerst.

```bash danger
pct stop 200
pct destroy 200
```

## Controle achteraf

- `pct list` toont container 200 met status `running`.
- Het besturingssysteem in de container komt overeen met de gekozen template.
- Je kunt twee verschillen tussen een container en een VM noemen, bijvoorbeeld kernel en opstarttijd.
- Na het opruimen staat 200 niet meer in `pct list`.

---
id: oefen-cloud-azure-vm-nsg
title: Oefenopdracht: Een Azure-VM aanmaken met een NSG die RDP alleen vanaf één IP-adres toestaat
category: oefenopdrachten
subcategory: cloud
description: Een cloud-VM wordt met een beperkte netwerkbeveiligingsgroep uitgerold.
kind: template
platform: Microsoft Azure met Azure CLI
difficulty: gemiddeld
tech: [Azure, Azure CLI, NSG]
tags: [oefenopdracht, azure, vm, nsg, rdp, netwerkbeveiliging]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: Microsoft Azure documentatie | https://learn.microsoft.com/azure/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je rolt een Windows-VM in Azure uit en zorgt dat RDP alleen bereikbaar is vanaf jouw eigen publieke IP-adres. Zo ervaar je dat een open RDP-poort naar het hele internet vermeden kan worden.

## Voorbereiding

Je hebt een Azure-abonnement, de Azure CLI en je publieke IP-adres (zoek dat op via een website als ifconfig.me). Een VM kost geld zolang hij bestaat; ruim dus na afloop op. Gebruik een wachtwoord dat je niet elders gebruikt.

## Opdracht

1. Maak een resourcegroep.
2. Maak een NSG met een inkomende regel die poort 3389 alleen toestaat vanaf jouw IP-adres.
3. Maak de VM en koppel de NSG, zonder dat Azure zelf een open RDP-regel toevoegt.
4. Controleer de regels en test RDP vanaf je eigen netwerk.
5. Test vanaf een ander netwerk, zoals een mobiele hotspot, dat de verbinding niet lukt.

## Voorbeeldcommando's

```bash change
az group create --name rg-oefen --location westeurope
az network nsg create --resource-group rg-oefen --name nsg-oefen
az network nsg rule create --resource-group rg-oefen --nsg-name nsg-oefen --name allow-rdp-eigen-ip --priority 100 --direction Inbound --access Allow --protocol Tcp --destination-port-ranges 3389 --source-address-prefixes <eigen-ip>/32
az vm create --resource-group rg-oefen --name vm-oefen01 --image Win2022Datacenter --admin-username azureadmin --admin-password <wachtwoord> --nsg nsg-oefen --nsg-rule NONE
```

```bash safe
az network nsg rule list --resource-group rg-oefen --nsg-name nsg-oefen --output table
az vm show --resource-group rg-oefen --name vm-oefen01 --show-details --query publicIps --output tsv
```

```powershell safe
Test-NetConnection -ComputerName <publiek-ip-van-vm> -Port 3389
```

## Opruimen

Het volgende commando verwijdert de resourcegroep met alles erin, inclusief de VM en schijven.

```bash danger
az group delete --name rg-oefen --yes
```

## Controle achteraf

- De regel `allow-rdp-eigen-ip` toont als bron alleen jouw adres met `/32`.
- Vanaf jouw netwerk is poort 3389 bereikbaar, vanaf de hotspot niet.
- Je kunt uitleggen waarom een bronbeperking in de NSG veiliger is dan alleen een sterk wachtwoord.
- Na het opruimen bestaat `rg-oefen` niet meer.

---
id: oefen-cloud-azure-blob-sas
title: Oefenopdracht: Een bestand uit Azure Blob Storage delen met een tijdelijke SAS-link
category: oefenopdrachten
subcategory: cloud
description: Een SAS-token met beperkte rechten en verloopdatum wordt gemaakt en getest.
kind: template
platform: Microsoft Azure met Azure CLI
difficulty: gemiddeld
tech: [Azure Blob Storage, SAS, Azure CLI, curl]
tags: [oefenopdracht, azure, blob, sas, delen, toegang]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: Microsoft Azure documentatie | https://learn.microsoft.com/azure/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je deelt één bestand uit een privé-container met iemand zonder de opslagsleutel weg te geven. Je gebruikt een SAS (shared access signature) met leesrechten en een korte geldigheid.

## Voorbereiding

Je hebt een Azure-abonnement, de Azure CLI en een ingelogde sessie (`az login`). Je account heeft op de opslagaccount de rol Storage Blob Data Contributor of hoger nodig. De naam van een opslagaccount moet wereldwijd uniek zijn en bestaat uit 3 tot 24 kleine letters en cijfers.

## Opdracht

1. Maak een resourcegroep, een opslagaccount en een privécontainer.
2. Upload een testbestand.
3. Controleer dat het bestand zonder SAS niet bereikbaar is.
4. Maak een SAS met alleen leesrechten, alleen https en een geldigheid van één uur.
5. Open de link, probeer daarna met dezelfde link te schrijven en wacht tot de link is verlopen.

## Voorbeeldcommando's

```bash change
az group create --name rg-sas --location westeurope
az storage account create --name <opslagnaam> --resource-group rg-sas --location westeurope --sku Standard_LRS
az storage container create --account-name <opslagnaam> --name oefen --auth-mode login
echo "testinhoud" > rapport.txt
az storage blob upload --account-name <opslagnaam> --container-name oefen --name rapport.txt --file rapport.txt --auth-mode login
```

```bash safe
az storage blob generate-sas --account-name <opslagnaam> --container-name oefen --name rapport.txt --permissions r --expiry $(date -u -d '+1 hour' '+%Y-%m-%dT%H:%MZ') --https-only --full-uri --auth-mode login --as-user
curl -I "https://<opslagnaam>.blob.core.windows.net/oefen/rapport.txt"
curl -I "<sas-link-uit-vorige-stap>"
curl -X PUT -H "x-ms-blob-type: BlockBlob" --data "x" "<sas-link-uit-vorige-stap>"
```

Een SAS die met `--as-user` is gemaakt (user delegation) is maximaal zeven dagen geldig. Behandel de link als een wachtwoord: wie hem heeft, heeft de rechten.

## Opruimen

```bash danger
az group delete --name rg-sas --yes
```

## Controle achteraf

- Zonder SAS geeft de blob een foutstatus (403 of 404), met SAS status 200.
- De PUT-poging met een alleen-lezen SAS wordt geweigerd.
- Na het verlopen van de link geeft ook de leesactie een 403.
- Je kunt uitleggen waarom een SAS veiliger is dan de accountsleutel delen.

---
id: oefen-m365-gedeelde-mailbox
title: Oefenopdracht: Een gedeelde mailbox aanmaken en rechten toekennen in Exchange Online
category: oefenopdrachten
subcategory: microsoft 365
description: Volledige toegang en verzenden als worden aan een team toegekend en getest.
kind: template
platform: Microsoft 365 met Exchange Online PowerShell
difficulty: gemiddeld
tech: [Exchange Online, PowerShell]
tags: [oefenopdracht, exchange-online, gedeelde-mailbox, fullaccess, sendas, rechten]
wp: [B1-K1-W3, B1-K3-W2]
status: general
source: Microsoft 365 documentatie | https://learn.microsoft.com/microsoft-365/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je richt een gedeelde mailbox in voor een team, bijvoorbeeld een supportadres. Je kent de rechten Volledige toegang (lezen en beheren) en Verzenden als (versturen namens het adres) toe en test beide.

## Voorbereiding

Je hebt een testtenant met een beheerdersrol voor Exchange, de module ExchangeOnlineManagement en twee testgebruikers, `anna@bedrijf.example` en `bram@bedrijf.example`. Een gedeelde mailbox heeft geen licentie nodig zolang hij kleiner blijft dan 50 GB en geen archief of andere extra functies krijgt.

## Opdracht

1. Verbind met Exchange Online.
2. Maak de gedeelde mailbox `support@bedrijf.example`.
3. Geef Anna Volledige toegang met automatisch koppelen en Bram alleen Verzenden als.
4. Controleer de toegekende rechten.
5. Laat Anna de mailbox openen en laat Bram een testbericht versturen als het supportadres. Merk op wat Bram niet kan lezen.

## Voorbeeldcommando's

```powershell change
Connect-ExchangeOnline
New-Mailbox -Shared -Name "Support" -DisplayName "Support" -Alias support -PrimarySmtpAddress support@bedrijf.example
Add-MailboxPermission -Identity support@bedrijf.example -User anna@bedrijf.example -AccessRights FullAccess -AutoMapping $true
Add-RecipientPermission -Identity support@bedrijf.example -Trustee bram@bedrijf.example -AccessRights SendAs
```

```powershell safe
Get-MailboxPermission -Identity support@bedrijf.example | Where-Object { $_.User -notlike "NT AUTHORITY*" }
Get-RecipientPermission -Identity support@bedrijf.example
```

Het kan een tijd duren voordat de mailbox in Outlook van Anna verschijnt. Voor een heel team is het beter de rechten aan een beveiligingsgroep toe te kennen dan aan losse gebruikers.

## Opruimen

Verwijderen van een mailbox verwijdert ook de berichten erin.

```powershell danger
Remove-Mailbox -Identity support@bedrijf.example
```

## Controle achteraf

- `Get-MailboxPermission` toont Anna met `FullAccess`, `Get-RecipientPermission` toont Bram met `SendAs`.
- Anna ziet de mailbox in Outlook en kan de berichten lezen.
- Bram kan versturen als `support@bedrijf.example` maar de inhoud niet lezen.
- Je kunt het verschil tussen Volledige toegang en Verzenden als in een zin uitleggen.

---
id: oefen-m365-groepslicenties
title: Oefenopdracht: Licenties toewijzen via een groep in Microsoft Entra ID
category: oefenopdrachten
subcategory: microsoft 365
description: Groepsgebaseerde licentietoewijzing wordt ingesteld en op fouten gecontroleerd.
kind: template
platform: Microsoft Entra ID met Microsoft Graph PowerShell
difficulty: gemiddeld
tech: [Microsoft Entra ID, Microsoft Graph PowerShell]
tags: [oefenopdracht, entra-id, licenties, groepen, usagelocation, microsoft-365]
wp: [B1-K1-W3, B1-K3-W2]
status: general
source: Microsoft Entra documentatie | https://learn.microsoft.com/entra/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je wijst een licentie toe aan een groep in plaats van aan losse gebruikers. Daarna controleer je of iedereen de licentie echt heeft gekregen en zoek je uit waarom het soms misgaat.

## Voorbereiding

Je hebt een testtenant met een beschikbare licentie, een beveiligingsgroep `GRP-Licentie-Test` met twee testgebruikers als lid en een beheerdersrol die licenties mag beheren. Installeer de module Microsoft.Graph.

## Opdracht

1. Controleer dat beide gebruikers een gebruikslocatie (usage location) hebben. Zonder dit kan een licentie niet worden toegewezen.
2. Wijs in het Entra-beheercentrum de licentie toe aan de groep, via de licentiepagina van het product en de optie voor gelicentieerde groepen.
3. Wacht enkele minuten en controleer de status per gebruiker.
4. Haal een van de gebruikers uit de groep en controleer dat de licentie wordt ingetrokken.
5. Veroorzaak bewust een fout door bij een gebruiker de gebruikslocatie leeg te maken en de groep opnieuw te verwerken.

## Voorbeeldcommando's

```powershell safe
Connect-MgGraph -Scopes "User.Read.All","Group.Read.All"
Get-MgUser -UserId anna@bedrijf.example -Property DisplayName,UsageLocation | Select-Object DisplayName, UsageLocation
Get-MgUser -UserId anna@bedrijf.example -Property LicenseAssignmentStates | Select-Object -ExpandProperty LicenseAssignmentStates
```

```powershell change
Connect-MgGraph -Scopes "User.ReadWrite.All"
Update-MgUser -UserId anna@bedrijf.example -UsageLocation NL
```

In de uitvoer van `LicenseAssignmentStates` staat per licentie `AssignedByGroup` (het id van de groep) en een `State`. Een `Error` met bijvoorbeeld `CountViolation` betekent te weinig licenties, `MutuallyExclusiveViolation` een conflict tussen twee licenties.

## Controle achteraf

- Beide gebruikers tonen de licentie met `State` Active en `AssignedByGroup` gelijk aan de groep.
- De uitgeschreven gebruiker heeft de licentie niet meer.
- Je hebt de foutstatus gezien en kunt de oorzaak en oplossing benoemen.
- Je kunt een voordeel van groepslicenties noemen, zoals automatische intrekking bij vertrek uit de groep.

---
id: oefen-m365-dynamische-groep
title: Oefenopdracht: Een dynamische groep maken op basis van afdeling in Entra ID
category: oefenopdrachten
subcategory: microsoft 365
description: Een lidmaatschapsregel vult een groep automatisch op basis van gebruikerskenmerken.
kind: template
platform: Microsoft Entra ID met Microsoft Graph PowerShell
difficulty: gemiddeld
tech: [Microsoft Entra ID, Microsoft Graph PowerShell]
tags: [oefenopdracht, entra-id, dynamische-groep, lidmaatschapsregel, afdeling]
wp: [B1-K1-W3, B1-K3-W2]
status: general
source: Microsoft Entra documentatie | https://learn.microsoft.com/entra/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je maakt een groep waarvan de leden niet handmatig worden beheerd maar volgen uit het kenmerk afdeling. Je ziet hoe een wijziging aan een gebruiker de groep automatisch aanpast.

## Voorbereiding

Dynamische groepen vereisen een Entra ID P1-licentie in de tenant, en de gebruikers die lid worden hebben die licentie ook nodig. Je hebt een testtenant, de module Microsoft.Graph en twee testgebruikers: Anna met afdeling `Verkoop`, Bram met een andere afdeling.

## Opdracht

1. Maak een dynamische beveiligingsgroep `GRP-Verkoop` met de regel dat de afdeling gelijk is aan `Verkoop`.
2. Wacht tot de groep is verwerkt en controleer wie lid is.
3. Zet de afdeling van Bram op `Verkoop` en controleer later opnieuw.
4. Probeer Bram handmatig uit de groep te verwijderen en noteer wat er gebeurt.
5. Verander de afdeling van Anna en controleer dat ze uit de groep verdwijnt.

## Voorbeeldcommando's

```powershell change
Connect-MgGraph -Scopes "Group.ReadWrite.All","User.ReadWrite.All"
New-MgGroup -DisplayName "GRP-Verkoop" -MailEnabled:$false -MailNickname "grp-verkoop" -SecurityEnabled -GroupTypes "DynamicMembership" -MembershipRule '(user.department -eq "Verkoop")' -MembershipRuleProcessingState "On"
Update-MgUser -UserId bram@bedrijf.example -Department "Verkoop"
```

```powershell safe
$groep = Get-MgGroup -Filter "displayName eq 'GRP-Verkoop'"
Get-MgGroupMember -GroupId $groep.Id | ForEach-Object { $_.AdditionalProperties.userPrincipalName }
```

Het bijwerken van het lidmaatschap kost enkele minuten tot langer, afhankelijk van de grootte van de tenant. Een dynamische groep laat geen handmatige leden toe; het lidmaatschap volgt altijd de regel.

## Opruimen

```powershell danger
Remove-MgGroup -GroupId $groep.Id
```

## Controle achteraf

- Anna staat in de groep en Bram pas nadat zijn afdeling is aangepast.
- Een handmatige wijziging van het lidmaatschap is niet mogelijk.
- Na het wijzigen van Annas afdeling is zij geen lid meer.
- Je kunt een nadeel noemen: onjuiste of lege kenmerken in de gebruikersgegevens leiden tot onjuiste groepen.

---
id: oefen-m365-berichttracering
title: Oefenopdracht: Een niet-aangekomen e-mail opsporen met berichttracering
category: oefenopdrachten
subcategory: microsoft 365
description: Met message trace wordt vastgesteld waar een bericht is blijven hangen.
kind: template
platform: Microsoft 365 met Exchange Online
difficulty: gemiddeld
tech: [Exchange Online, Berichttracering, PowerShell]
tags: [oefenopdracht, exchange-online, message-trace, mailflow, troubleshooting, servicedesk]
wp: [B1-K1-W3, B1-K3-W2]
status: general
source: Microsoft 365 documentatie | https://learn.microsoft.com/microsoft-365/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker meldt dat een e-mail niet is aangekomen. Je zoekt met berichttracering uit of het bericht is bezorgd, geweigerd, in quarantaine gezet of nog onderweg is.

## Voorbereiding

Je hebt een testtenant met twee mailboxen en een rol waarmee je berichttracering mag uitvoeren. Verstuur vooraf drie berichten van `anna@bedrijf.example` naar `bram@bedrijf.example`: een normaal bericht, een bericht met een onbekend ontvangeradres en een bericht met een testbijlage die je filter kan blokkeren.

## Opdracht

1. Open in het Exchange-beheercentrum de berichttracering onder Mailflow en zoek op afzender en ontvanger over de laatste twee dagen.
2. Noteer per bericht de status.
3. Open de details van het mislukte bericht en lees waar het is gestopt en waarom.
4. Herhaal het zoeken met PowerShell.
5. Schrijf per bericht een antwoord voor de melder: wat is er gebeurd en wat moet hij doen.

## Voorbeeldcommando's

```powershell safe
Connect-ExchangeOnline
$trace = Get-MessageTrace -SenderAddress anna@bedrijf.example -RecipientAddress bram@bedrijf.example -StartDate (Get-Date).AddDays(-2) -EndDate (Get-Date)
$trace | Select-Object Received, Subject, Status
Get-MessageTraceDetail -MessageTraceId $trace[0].MessageTraceId -RecipientAddress bram@bedrijf.example
```

In nieuwere versies van de module heet de cmdlet `Get-MessageTraceV2`; controleer met `Get-Command *MessageTrace*` welke je tenant biedt. Tracering van recente berichten reikt ongeveer tien dagen terug.

| Status | Betekenis |
| --- | --- |
| Delivered | Bezorgd in de mailbox of bij de volgende server |
| Failed | Bezorging mislukt, details tonen de reden |
| Pending | Nog onderweg of wordt opnieuw geprobeerd |
| FilteredAsSpam | Door spamfilter afgevangen |
| Quarantined | In quarantaine geplaatst |

## Controle achteraf

- Je hebt voor elk bericht de status gevonden en kunt de gebeurtenis in de details aanwijzen.
- Het bericht met onbekend adres is met een duidelijke fout mislukt.
- Een bericht met status Delivered is te vinden in de mailbox, eventueel in de map Ongewenste e-mail.
- Je kunt beschrijven waarom je het verzenden van een bericht niet kunt aantonen zonder tracering.

---
id: oefen-m365-sharepoint-extern-delen
title: Oefenopdracht: Externe deelinstellingen van een SharePoint-site controleren en beperken
category: oefenopdrachten
subcategory: microsoft 365
description: Deelniveaus en bestaande externe links van een site worden beoordeeld en aangescherpt.
kind: template
platform: Microsoft 365 met SharePoint Online
difficulty: gemiddeld
tech: [SharePoint Online, SharePoint Online Management Shell]
tags: [oefenopdracht, sharepoint, extern-delen, sharingcapability, beveiliging, rechten]
wp: [B1-K1-W3, B1-K3-W2]
status: general
source: Microsoft 365 documentatie | https://learn.microsoft.com/microsoft-365/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je beoordeelt hoe ruim externe delen is ingesteld op een SharePoint-site, bekijkt wat er al extern gedeeld is en scherpt het deelniveau aan tot wat de site echt nodig heeft.

## Voorbereiding

Je hebt een testtenant, een SharePoint-beheerdersrol, de module Microsoft.Online.SharePoint.PowerShell en een testsite met enkele bestanden waarvan er een extern is gedeeld. Noteer vooraf het huidige deelniveau zodat je het kunt herstellen.

## Opdracht

1. Bekijk de tenantinstelling en het deelniveau van de site.
2. Bekijk in de site bij Toegang beheren welke bestanden en mappen extern zijn gedeeld.
3. Beperk de site tot alleen bestaande externe gebruikers.
4. Verwijder een overbodige externe link of toegang.
5. Controleer dat de nieuwe instelling actief is en leg vast wat je hebt gewijzigd.

## Voorbeeldcommando's

```powershell safe
Connect-SPOService -Url https://<tenant>-admin.sharepoint.com
Get-SPOTenant | Select-Object SharingCapability
Get-SPOSite -Identity https://<tenant>.sharepoint.com/sites/project | Select-Object Url, SharingCapability
```

```powershell change
Set-SPOSite -Identity https://<tenant>.sharepoint.com/sites/project -SharingCapability ExistingExternalUserSharingOnly
```

| Waarde | Betekenis |
| --- | --- |
| Disabled | Geen extern delen |
| ExistingExternalUserSharingOnly | Alleen gasten die al in de directory staan |
| ExternalUserSharingOnly | Nieuwe gasten met verificatiecode of account |
| ExternalUserAndGuestSharing | Ook anonieme koppelingen |

Een site kan nooit ruimer zijn dan de tenantinstelling; een strengere instelling op de tenant gaat voor.

## Opruimen

Zet na de oefening het deelniveau terug naar de waarde die je had genoteerd, zodat je de testsite niet onbedoeld beperkt laat.

```powershell change
Set-SPOSite -Identity https://<tenant>.sharepoint.com/sites/project -SharingCapability <oorspronkelijke-waarde>
```

## Controle achteraf

- `Get-SPOSite` toont `ExistingExternalUserSharingOnly` tijdens de oefening.
- Het niet langer nodige externe delen is verwijderd.
- Je kunt voor elk deelniveau een situatie noemen waarin het past.
- De oorspronkelijke waarde is hersteld en genoteerd.
