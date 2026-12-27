import { TriangleAlert } from 'lucide-react';
import { FC } from 'react';
import { useTranslation } from 'react-i18next';

export const ErrorBox: FC<{ msgs: string[] }> = ({ msgs }) => {
    const { t } = useTranslation('common');

    if (msgs.length === 0) return null;
    return (
        <div className="flex items-start gap-3 p-4 rounded-ui-sm bg-ui-danger-soft border border-ui-danger/25 text-ui-danger">
            <TriangleAlert className="mt-1" size={20} />
            <div className="grow">
                <h6 className="font-medium mb-2">{t('state.configurationError', { defaultValue: 'Configuration Error' })}</h6>
                <ul className="mb-0 pl-4 list-disc">
                    {msgs.map((v, index) => (
                        <li key={index}>{v}</li>
                    ))}
                </ul>
            </div>
        </div>
    );
};

export const ErrorMsg: FC<{ msg: string, code?: string, raw?: string }> = ({ msg, code, raw }) => {
    return (
        <div className="p-4 rounded-ui-sm bg-ui-danger-soft text-ui-danger border border-ui-danger/30">
            <h4 className="font-semibold text-lg mb-2">{code} - {msg}</h4>
            <pre className="mb-0 text-sm whitespace-pre-wrap">{raw}</pre>
        </div>
    );
};
