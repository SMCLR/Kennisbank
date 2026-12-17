---
id: wsrv-fin-ad-acl-bloodhound-audit-rechten
title: Overmatige Active Directory ACL-rechten opsporen en opschonen met PowerShell
category: windows-server
subcategory: Active Directory
description: Spoor gevaarlijke Active Directory-machtigingen zoals GenericAll, WriteDacl en WriteOwner op met PowerShell en verwijder onbedoelde aanvalspaden veilig.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory]
tags: [active directory, acl, dacl, genericall, writedacl, writeowner, beveiligingsaudit, privilege escalation, bloodhound, powershell]
wp: [B1-K2-W2, P2-K2-W1]
related: [ad-delegation-of-control-ou-rechten, ad-adminsdholder-admincount, ad-gezondheidscheck-procedure, windows-server-ad-audit-wijzigingen-traceren]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In veel Active Directory-omgevingen hopen zich in de loop der jaren brede machtigingen op door tijdelijke delegaties, migraties of verouderde beheerscripts. Aanvalspad-analyses (zoals met BloodHound) leggen deze zwakke plekken direct bloot: een regulier account met `GenericAll`, `WriteDacl` of `WriteOwner` op een groep, OU of gebruikersaccount kan vaak zonder domeinbeheerrechten alsnog escaleren naar volledige controle.

Met de standaard `ActiveDirectory`-module en de `AD:`-drive in PowerShell controleer je zelf de Discretionary Access Control Lists (DACL's) op kritieke objecten, zonder extra software op een domeincontroller te hoeven installeren. Zo identificeer je niet-standaard expliciete machtigingen, leg je eerst een back-up vast en verwijder je overmatige Access Control Entries (ACE's) gecontroleerd.

| Recht (ActiveDirectoryRights) | Praktisch risico | Typisch misbruikscenario | Aanbevolen actie |
| --- | --- | --- | --- |
| `GenericAll` | Volledige controle over het doelobject | Wachtwoord resetten, groepslidmaatschap aanpassen of SPN zetten | Vervangen door specifieke gedelegeerde rechten |
| `WriteDacl` | Mag de beveiligingslijst (DACL) herschrijven | Zichzelf `GenericAll` toekennen op groep of gebruiker | Verwijderen voor niet-beheeraccounts |
| `WriteOwner` | Mag eigenaar van het object wijzigen | Eigenaar worden en daarna de DACL aanpassen | Verwijderen en eigenaar terugzetten naar `Domain Admins` |
| `GenericWrite` | Mag bijna alle niet-beveiligde attributen schrijven | `msDS-KeyCredentialLink` of logon-script aanpassen | Beperken tot exact benodigde attributen |

## Stappenplan

Inventariseer eerst alle expliciete (niet-overgenomen) risicovolle ACE's op groepen en OU's binnen een specifieke scope, waarbij standaard ingebouwde beheergroepen worden uitgefilterd.

```powershell safe
Import-Module ActiveDirectory

$risicoRechten = "GenericAll|WriteDacl|WriteOwner"
$standaardBeheerders = @(
    "NT AUTHORITY\SYSTEM",
    "BUILTIN\Administrators",
    "CONTOSO\Domain Admins",
    "CONTOSO\Enterprise Admins"
)

$doelen = Get-ADOrganizationalUnit -Filter * -Server "SRV-DC01.contoso.local" |
    Select-Object -ExpandProperty DistinguishedName
$doelen += Get-ADGroup -Filter "GroupCategory -eq 'Security'" -Server "SRV-DC01.contoso.local" |
    Select-Object -ExpandProperty DistinguishedName

$bevindingen = foreach ($dn in $doelen) {
    $acl = Get-Acl -Path "AD:\$dn"
    foreach ($ace in $acl.Access) {
        if (-not $ace.IsInherited -and
            $ace.AccessControlType -eq "Allow" -and
            $ace.ActiveDirectoryRights.ToString() -match $risicoRechten -and
            $standaardBeheerders -notcontains $ace.IdentityReference.Value) {
            [PSCustomObject]@{
                ObjectDN = $dn
                Identity = $ace.IdentityReference.Value
                Rights   = $ace.ActiveDirectoryRights.ToString()
                Owner    = $acl.Owner
            }
        }
    }
}

$bevindingen | Format-Table -AutoSize
$bevindingen | Export-Csv -Path "C:\Audits\AD-ACL-Bevindingen.csv" -NoTypeInformation -Encoding UTF8
```

Maak voordat je rechten wijzigt altijd een herstelbare snapshot van de huidige ACL van het doelobject en verwijder daarna uitsluitend de bevestigde overmatige ACE.

```powershell change admin
$doelDN = "CN=Tier1-ServerBeheer,OU=Groepen,DC=contoso,DC=local"
$ongewenstePrincipal = "CONTOSO\svc-helpdesk-oud"

# Huidige ACL veiligstellen voor eventuele terugrol
$acl = Get-Acl -Path "AD:\$doelDN"
$acl | Export-Clixml -Path "C:\Audits\Backup-ACL-Tier1-ServerBeheer.xml"

# Specifieke expliciete ACE's met risicorechten verwijderen
$teVerwijderen = $acl.Access | Where-Object {
    -not $_.IsInherited -and
    $_.IdentityReference.Value -eq $ongewenstePrincipal -and
    $_.ActiveDirectoryRights.ToString() -match "GenericAll|WriteDacl|WriteOwner"
}

foreach ($regel in $teVerwijderen) {
    $acl.RemoveAccessRuleSpecific($regel)
}

Set-Acl -Path "AD:\$doelDN" -AclObject $acl
```

## Voorbeeld

Onderstaande uitvoer toont de audit op `SRV-DC01.contoso.local` waarbij een oud serviceaccount ten onrechte `WriteDacl` blijkt te bezitten op een beheergroep, gevolgd door het opschonen.

```text output
PS C:\> $bevindingen | Format-Table -AutoSize

ObjectDN                                            Identity                 Rights    Owner
--------                                            --------                 ------    -----
CN=Tier1-ServerBeheer,OU=Groepen,DC=contoso,DC=local CONTOSO\svc-helpdesk-oud WriteDacl CONTOSO\Domain Admins
OU=Werkstations,DC=contoso,DC=local                 CONTOSO\GG-Stage-IT      GenericAll CONTOSO\Domain Admins

PS C:\> Set-Acl -Path "AD:\$doelDN" -AclObject $acl
PS C:\> (Get-Acl -Path "AD:\$doelDN").Access | Where-Object { $_.IdentityReference -eq "CONTOSO\svc-helpdesk-oud" }
(geen uitvoer - expliciete ACE succesvol verwijderd)
```

## Veelvoorkomende fouten

- **Overgenomen rechten proberen te verwijderen op een subobject:** Als `IsInherited` gelijk is aan `True`, heeft `RemoveAccessRuleSpecific` geen effect op het doelobject. Spoor eerst het bovenliggende OU- of domeinobject op waar het recht expliciet is ingesteld.
- **AdminSDHolder overschrijft handmatige wijzigingen:** Bij accounts en groepen met `adminCount=1` herstelt het `SDProp`-proces op de PDC Emulator elke 60 minuten de ACL vanuit `CN=AdminSDHolder,CN=System`. Pas ongewenste rechten op beschermde objecten daarom altijd aan op het `AdminSDHolder`-object zelf.
- **Legitieme applicatie- of synchronisatieaccounts verbreken:** Accounts voor Microsoft Entra Connect, Exchange of geautomatiseerde provisioning hebben soms gerichte rechten nodig. Controleer eerst de documentatie en eigenaar van een serviceaccount voordat je een ACE weghaalt.
- **Eigenaar (`Owner`) vergeten te controleren:** Een account zonder zichtbare `WriteDacl`-ACE kan alsnog de volledige ACL aanpassen als het als `Owner` van het object staat ingesteld. Controleer daarom altijd de eigenschap `$acl.Owner`.

## Controle achteraf

Verifieer met zowel PowerShell als `dsacls` dat de overmatige ACE verdwenen is, dat de eigenaar op `Domain Admins` staat en dat reguliere beheertaken op de doelgroep blijven werken.

```powershell safe
$doelDN = "CN=Tier1-ServerBeheer,OU=Groepen,DC=contoso,DC=local"
$aclNa = Get-Acl -Path "AD:\$doelDN"

Write-Output "Eigenaar: $($aclNa.Owner)"
$aclNa.Access |
    Where-Object { -not $_.IsInherited } |
    Select-Object IdentityReference, ActiveDirectoryRights, AccessControlType |
    Format-Table -AutoSize
```

```cmd safe
dsacls "CN=Tier1-ServerBeheer,OU=Groepen,DC=contoso,DC=local"
```

Controleer in de uitvoer dat `CONTOSO\svc-helpdesk-oud` niet meer voorkomt onder de expliciete machtigingen en dat alleen geautoriseerde beheergroepen rechten behouden.
