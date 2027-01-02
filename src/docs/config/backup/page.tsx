import { keys } from '@/api/keys';
import { SecretValues } from "@/component/secret-values";
import { RecoveryBackupPanel } from './recovery-panel';
import { RecoveryImportPanel } from './import-panel';
import { RecoveryResultPanel } from './result-panel';
import { PageHeader } from '@/ui/page-header';
import { useAsyncAction, useCloseGuard, useEditorDraft } from '@/hooks/use-editor-draft';
import { useTranslation } from 'react-i18next';

import { getBackupConfig, getBackupSecrets, saveBackupConfig } from "@/api/backup"
import { Button } from "@/ui/button"
import { Card, CardBody, CardFooter, CardHeader, MainContainer } from "@/ui/card";
import { IconBox } from "@/ui/icon-box";
import { SettingInputVertical, SettingPasswordVertical, SwitchCard } from "@/ui/forms"
import Loading from "@/ui/loading"
import { GlobalToastContext } from "@/ui/toast"
import type { BackupOption } from "@/contract/backup"
import { CloudUpload, Save } from "lucide-react"
import { useContext } from "react"
import useSWR from "swr"

function BackupPage() {
    const { t: uiT } = useTranslation('ui');

    const ctx = useContext(GlobalToastContext);
    const { data: server, error, isLoading, mutate } = useSWR(keys.backup.config, getBackupConfig, {
        revalidateOnFocus: false,
    });

    const { value: data, setValue, dirty, commit } = useEditorDraft("backup", server, () => undefined);
    const { pending: saving, run } = useAsyncAction(error => ctx.Error(String((error as { msg?: string })?.msg ?? error)));
    useCloseGuard(dirty, saving, () => undefined);
    const update = (fn: (prev: BackupOption) => BackupOption) => setValue(prev => prev ? fn(prev) : prev);
    const handleSave = () => {
        if (!data || saving) return;
        void run(async () => {
            const next = await saveBackupConfig(data);
            commit(next);
            await mutate(next, { revalidate: false });
            ctx.Info(uiT("save"));
        });
    };

    if (error !== undefined) return <Loading code={error.code} onRetry={() => void mutate()}>{error.msg}</Loading>
    if (isLoading || !data) return <Loading />

    return (
        <MainContainer><SecretValues value={data} load={getBackupSecrets}>

            <PageHeader title={uiT("backup")} />
            <fieldset disabled={saving} className="contents">
            <Card>
                <CardHeader><IconBox icon={CloudUpload} tone="primary" title={uiT('s3Storage')} description={uiT('s3StorageHint')} /></CardHeader>
                <CardBody>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <SwitchCard
                            label={uiT("s3BackupEnabled")}
                            description={uiT("enableAutomaticS3Sync")}
                            checked={data.s3.enabled}
                            onCheckedChange={(checked) => update(prev => ({ ...prev, s3: { ...prev.s3, enabled: checked } }))}
                        />
                        <SwitchCard
                            label={uiT("usePathStyle")}
                            description={uiT("compatibilityForMinioS3Clones")}
                            checked={data.s3.usePathStyle}
                            onCheckedChange={(checked) => update(prev => ({ ...prev, s3: { ...prev.s3, usePathStyle: checked } }))}
                        />
                        <div className="md:col-span-2">
                            <SettingInputVertical secret
                                label={uiT("endpointUrl")}
                                value={data.s3.endpointUrl}
                                onChange={(endpointUrl) => update(prev => ({ ...prev, s3: { ...prev.s3, endpointUrl } }))}
                                placeholder="https://s3.amazonaws.com"
                            />
                        </div>
                        <SettingInputVertical
                            label={uiT("bucketName")}
                            value={data.s3.bucket}
                            onChange={(bucket) => update(prev => ({ ...prev, s3: { ...prev.s3, bucket } }))}
                            placeholder="my-backup-bucket"
                        />
                        <SettingInputVertical
                            label={uiT("region")}
                            value={data.s3.region}
                            onChange={(region) => update(prev => ({ ...prev, s3: { ...prev.s3, region } }))}
                            placeholder="us-east-1"
                        />
                        <SettingPasswordVertical
                            label={uiT("accessKey")}
                            value={data.s3.accessKey}
                            onChange={(accessKey) => update(prev => ({ ...prev, s3: { ...prev.s3, accessKey } }))}
                            placeholder={uiT("enterAccessKey")}
                        />
                        <SettingPasswordVertical
                            label={uiT("secretKey")}
                            value={data.s3.secretKey}
                            onChange={(secretKey) => update(prev => ({ ...prev, s3: { ...prev.s3, secretKey } }))}
                            placeholder={uiT("enterSecretKey")}
                        />
                    </div>
                </CardBody>

                <CardFooter>
                    <div className="flex flex-wrap gap-2">
                        <Button onClick={handleSave} disabled={saving} aria-label={uiT("saveConfig")} title={uiT("saveConfigurationChanges")}>
                            <Save size={16} />
                            <span className="ml-2 hidden sm:inline">{uiT("saveConfig")}</span>
                        </Button>
                    </div>
                </CardFooter>
            </Card>

            </fieldset>
            <RecoveryBackupPanel policy={data.recovery} dirty={dirty} saving={saving} onSave={handleSave}
                onChange={recovery => update(previous => ({ ...previous, recovery }))} />
            <RecoveryImportPanel />
            <RecoveryResultPanel />
        </SecretValues></MainContainer>
    );
}

export default BackupPage;
