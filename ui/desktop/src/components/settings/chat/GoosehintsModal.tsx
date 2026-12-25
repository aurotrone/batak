import { useState, useEffect } from 'react';
import { Button } from '../../ui/button';
import { Check } from '../../icons';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../ui/dialog';
import { errorMessage } from '../../../utils/conversionUtils';
import { defineMessages, useIntl } from '../../../i18n';

const i18n = defineMessages({
  dialogTitle: {
    id: 'batakhintsModal.dialogTitle',
    defaultMessage: 'Configure Project Hints (.batakhints)',
  },
  dialogDescription: {
    id: 'batakhintsModal.dialogDescription',
    defaultMessage:
      'Provide additional context about your project to improve communication with Batak',
  },
  helpText1: {
    id: 'batakhintsModal.helpText1',
    defaultMessage:
      '.batakhints is a text file used to provide additional context about your project and improve the communication with Batak.',
  },
  helpText2: {
    id: 'batakhintsModal.helpText2',
    defaultMessage:
      "Please make sure {bold} extension is enabled in the extensions page. This extension is required to use .batakhints. You'll need to restart your session for .batakhints updates to take effect.",
  },
  helpText3: {
    id: 'batakhintsModal.helpText3',
    defaultMessage: 'See {link} for more information.',
  },
  helpTextLink: {
    id: 'batakhintsModal.helpTextLink',
    defaultMessage: 'using .batakhints',
  },
  errorReading: {
    id: 'batakhintsModal.errorReading',
    defaultMessage: 'Error reading .batakhints file: {error}',
  },
  fileFound: {
    id: 'batakhintsModal.fileFound',
    defaultMessage: '.batakhints file found at: {filePath}',
  },
  fileCreating: {
    id: 'batakhintsModal.fileCreating',
    defaultMessage: 'Creating new .batakhints file at: {filePath}',
  },
  placeholder: {
    id: 'batakhintsModal.placeholder',
    defaultMessage: 'Enter project hints here...',
  },
  savedSuccessfully: {
    id: 'batakhintsModal.savedSuccessfully',
    defaultMessage: 'Saved successfully',
  },
  close: {
    id: 'batakhintsModal.close',
    defaultMessage: 'Close',
  },
  saving: {
    id: 'batakhintsModal.saving',
    defaultMessage: 'Saving...',
  },
  save: {
    id: 'batakhintsModal.save',
    defaultMessage: 'Save',
  },
  failedToAccess: {
    id: 'batakhintsModal.failedToAccess',
    defaultMessage: 'Failed to access .batakhints file',
  },
  failedToSave: {
    id: 'batakhintsModal.failedToSave',
    defaultMessage: 'Failed to save .batakhints file',
  },
  developer: {
    id: 'batakhintsModal.developer',
    defaultMessage: 'Developer',
  },
});

const HelpText = () => {
  const intl = useIntl();

  return (
    <div className="text-sm flex-col space-y-4 text-text-secondary">
      <p>{intl.formatMessage(i18n.helpText1)}</p>
      <p>
        {intl.formatMessage(i18n.helpText2, {
          bold: <span className="font-bold">{intl.formatMessage(i18n.developer)}</span>,
        })}
      </p>
      <p>
        {intl.formatMessage(i18n.helpText3, {
          link: (
            <Button
              variant="link"
              className="text-blue-500 hover:text-blue-600 p-0 h-auto"
              onClick={() =>
                window.open(
                  'https://batak-docs.ai/docs/guides/using-batakhints/',
                  '_blank'
                )
              }
            >
              {intl.formatMessage(i18n.helpTextLink)}
            </Button>
          ),
        })}
      </p>
    </div>
  );
};

const ErrorDisplay = ({ error }: { error: Error }) => {
  const intl = useIntl();

  return (
    <div className="text-sm text-text-secondary">
      <div className="text-red-600">
        {intl.formatMessage(i18n.errorReading, { error: errorMessage(error) })}
      </div>
    </div>
  );
};

const FileInfo = ({ filePath, found }: { filePath: string; found: boolean }) => {
  const intl = useIntl();

  return (
    <div className="text-sm font-medium mb-2">
      {found ? (
        <div className="text-green-600">
          <Check className="w-4 h-4 inline-block" />{' '}
          {intl.formatMessage(i18n.fileFound, { filePath })}
        </div>
      ) : (
        <div>{intl.formatMessage(i18n.fileCreating, { filePath })}</div>
      )}
    </div>
  );
};

interface BatakhintsModalProps {
  directory: string;
  setIsBatakhintsModalOpen: (isOpen: boolean) => void;
}

export const BatakhintsModal = ({ directory, setIsBatakhintsModalOpen }: BatakhintsModalProps) => {
  const intl = useIntl();
  const batakhintsFilePath = `${directory}/.batakhints`;
  const [batakhintsFile, setBatakhintsFile] = useState<string>('');
  const [batakhintsFileFound, setBatakhintsFileFound] = useState<boolean>(false);
  const [batakhintsFileReadError, setBatakhintsFileReadError] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    const fetchBatakhintsFile = async () => {
      try {
        const { file, error, found } = await window.electron.readBatakhints();
        setBatakhintsFile(file);
        setBatakhintsFileFound(found);
        setBatakhintsFileReadError(error ?? '');
      } catch (error) {
        console.error('Error fetching .batakhints file:', error);
        setBatakhintsFileReadError(intl.formatMessage(i18n.failedToAccess));
      }
    };
    if (directory) fetchBatakhintsFile();
  }, [directory, intl]);

  const writeFile = async () => {
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      const saved = await window.electron.writeBatakhints(batakhintsFile);
      if (!saved) {
        throw new Error('Unable to save .batakhints');
      }
      setSaveSuccess(true);
      setBatakhintsFileFound(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error) {
      console.error('Error writing .batakhints file:', error);
      setBatakhintsFileReadError(intl.formatMessage(i18n.failedToSave));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={true} onOpenChange={(open) => setIsBatakhintsModalOpen(open)}>
      <DialogContent className="w-[80vw] max-w-[80vw] sm:max-w-[80vw] max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{intl.formatMessage(i18n.dialogTitle)}</DialogTitle>
          <DialogDescription>{intl.formatMessage(i18n.dialogDescription)}</DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 pt-2 pb-4">
          <HelpText />

          <div>
            {batakhintsFileReadError ? (
              <ErrorDisplay error={new Error(batakhintsFileReadError)} />
            ) : (
              <div className="space-y-2">
                <FileInfo filePath={batakhintsFilePath} found={batakhintsFileFound} />
                <textarea
                  value={batakhintsFile}
                  className="w-full h-80 border rounded-md p-2 text-sm resize-none bg-background-primary text-text-primary border-border-primary focus:outline-none focus:ring-2 focus:ring-blue-500"
                  onChange={(event) => setBatakhintsFile(event.target.value)}
                  placeholder={intl.formatMessage(i18n.placeholder)}
                />
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          {saveSuccess && (
            <span className="text-green-600 text-sm flex items-center gap-1 mr-auto">
              <Check className="w-4 h-4" />
              {intl.formatMessage(i18n.savedSuccessfully)}
            </span>
          )}
          <Button variant="outline" onClick={() => setIsBatakhintsModalOpen(false)}>
            {intl.formatMessage(i18n.close)}
          </Button>
          <Button onClick={writeFile} disabled={isSaving}>
            {isSaving ? intl.formatMessage(i18n.saving) : intl.formatMessage(i18n.save)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
