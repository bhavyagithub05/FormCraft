import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import SortableField from '../components/builder/SortableField';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getFormForEditing, createForm, updateForm } from '../services/api';
import { useFormBuilder } from '../context/FormContext';
import { Type, List, CheckSquare, CircleDot, Share2, Check, Mail, Upload, Calendar, ArrowLeft, Eye, EyeOff, Redo2, Save, Undo2 } from 'lucide-react';
import FieldProperties from '../components/builder/FieldProperties';
import FieldPreview from '../components/builder/FieldPreview';
import Toast from '../components/common/Toast';
import ConfirmModal from '../components/common/ConfirmModal';

const FormBuilder = () => {
  const { formId } = useParams();
  const navigate = useNavigate();

  const { formSchema, setFormSchema, addField, updateFormDetails, removeField, activeFieldId, setActiveFieldId } = useFormBuilder();

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [history, setHistory] = useState([formSchema]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const skipHistoryUpdate = useRef(false);
  const savedSchemaRef = useRef(JSON.stringify(formSchema));
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState(null);
  const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false);
  const closeToast = useCallback(() => setToast(null), []);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 }, // 8px movement required to start drag
    })
  );

  // 3. Handle the reordering logic
  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (active.id !== over.id) {
      const oldIndex = formSchema.fields.findIndex((f) => f.id === active.id);
      const newIndex = formSchema.fields.findIndex((f) => f.id === over.id);
      
      const newOrder = arrayMove(formSchema.fields, oldIndex, newIndex);
      setFormSchema({ ...formSchema, fields: newOrder });
    }
  };

  const resetHistory = useCallback((schema) => {
    skipHistoryUpdate.current = true;
    savedSchemaRef.current = JSON.stringify(schema);
    setHistory([schema]);
    setHistoryIndex(0);
    setFormSchema(schema);
  }, [setFormSchema]);

  useEffect(() => {
    if (skipHistoryUpdate.current) {
      skipHistoryUpdate.current = false;
      return;
    }

    setHistory((previousHistory) => {
      const currentSchema = previousHistory[historyIndex];
      if (JSON.stringify(currentSchema) === JSON.stringify(formSchema)) {
        return previousHistory;
      }

      const nextHistory = [...previousHistory.slice(0, historyIndex + 1), formSchema];
      setHistoryIndex(nextHistory.length - 1);
      return nextHistory;
    });
  }, [formSchema, historyIndex]);

  const handleUndo = () => {
    if (historyIndex === 0) return;
    const nextIndex = historyIndex - 1;
    skipHistoryUpdate.current = true;
    setHistoryIndex(nextIndex);
    setFormSchema(history[nextIndex]);
  };

  const handleRedo = () => {
    if (historyIndex >= history.length - 1) return;
    const nextIndex = historyIndex + 1;
    skipHistoryUpdate.current = true;
    setHistoryIndex(nextIndex);
    setFormSchema(history[nextIndex]);
  };

  const handleBack = () => {
    if (isSaving) return;
    if (savedSchemaRef.current !== JSON.stringify(formSchema)) {
      setIsDiscardModalOpen(true);
      return;
    }

    navigate('/');
  };

  const handleDiscardChanges = () => {
    setIsDiscardModalOpen(false);
    navigate('/');
  };

  const handleCopyLink = () => {
    // Generates the full URL based on whatever domain you are currently on
    const shareableLink = `${window.location.origin}/form/${formId}`;
    
    // Copies it to the user's clipboard
    navigator.clipboard.writeText(shareableLink);
    
    // Shows the checkmark for 2 seconds, then reverts back
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    if (formId) {
      const fetchForm = async () => {
        try {
          const response = await getFormForEditing(formId);
          resetHistory(response.data);
        } catch (error) {
          console.error("Failed to fetch form", error);
          alert("Form not found");
          navigate('/'); 
        } finally {
          setIsLoading(false);
        }
      };
      fetchForm();
    } else {
      Promise.resolve().then(() => {
        resetHistory({ title: 'Untitled Form', description: '', fields: [] });
        setIsLoading(false);
      });
    }
  }, [formId, navigate, resetHistory]);

  const handleSaveForm = async () => {
    if (formSchema.fields.length === 0) {
      setToast({ message: 'Please add at least one field before saving the form.', type: 'warning' });
      return;
    }

    setIsSaving(true);
    try {
      if (formId) {
        await updateForm(formId, formSchema);
        savedSchemaRef.current = JSON.stringify(formSchema);
        setToast({ message: 'Form updated successfully!', type: 'success' });
      } else {
        await createForm(formSchema);
        navigate('/', {
          state: { toast: { message: 'Form created successfully!', type: 'success' } },
        });
      }
    } catch (error) {
      console.error('Error saving form:', error);
      setToast({ message: 'Failed to save the form.', type: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-slate-950">
        <p className="text-gray-500 dark:text-gray-400 font-medium text-lg">Loading form workspace...</p>
      </div>
    );
  }

  return (
    // OUTER WRAPPER: Stacks naturally on mobile, strict 3-column height on Desktop
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950 transition-colors duration-500">
      <Toast
        message={toast?.message}
        type={toast?.type}
        onClose={closeToast}
      />
      <ConfirmModal
        isOpen={isDiscardModalOpen}
        title="Unsaved changes"
        message="You have unsaved changes. Discard them and return to the dashboard?"
        confirmText="Discard changes"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleDiscardChanges}
        onCancel={() => setIsDiscardModalOpen(false)}
      />
      <header className="sticky top-0 z-30 grid min-h-16 grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-gray-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
        <div className="flex items-center gap-3 justify-self-start">
          <button
            type="button"
            onClick={handleBack}
            disabled={isSaving}
            aria-label="Back to dashboard"
            title="Back to dashboard"
            className="rounded-lg p-2 text-gray-600 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:text-gray-300 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <span className="hidden text-sm font-semibold text-gray-700 dark:text-gray-200 sm:inline">Form Builder</span>
        </div>

        {isPreviewing ? (
          <div className="justify-self-center" aria-hidden="true" />
        ) : (
          <div className="flex items-center gap-2 justify-self-center">
            <button
              type="button"
              onClick={handleUndo}
              disabled={historyIndex === 0}
              aria-label="Undo"
              title="Undo"
              className="rounded-lg border border-gray-200 p-2 text-gray-700 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-gray-200 dark:hover:bg-slate-800"
            >
              <Undo2 className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
              aria-label="Redo"
              title="Redo"
              className="rounded-lg border border-gray-200 p-2 text-gray-700 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-gray-200 dark:hover:bg-slate-800"
            >
              <Redo2 className="h-5 w-5" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2 justify-self-end">
          <button
            type="button"
            onClick={() => setIsPreviewing((previewing) => !previewing)}
            className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-100 dark:border-slate-700 dark:text-gray-200 dark:hover:bg-slate-800"
          >
            {isPreviewing ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            <span className="hidden sm:inline">{isPreviewing ? 'Edit Form' : 'Preview'}</span>
          </button>
          <button
            type="button"
            onClick={handleSaveForm}
            disabled={isSaving}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4"
          >
            <Save className="h-4 w-4" />
            <span className="hidden sm:inline">{isSaving ? 'Saving...' : 'Save Form'}</span>
          </button>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-4rem)] flex-col lg:h-[calc(100vh-4rem)] lg:flex-row lg:overflow-hidden">
      {/* LEFT SIDEBAR: Tool Panel */}
      {!isPreviewing && <div className="w-full lg:w-64 bg-white dark:bg-slate-900 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-white/5 p-4 flex flex-col shrink-0 lg:overflow-y-auto transition-colors duration-500 relative z-10">
        <h2 className="font-bold text-lg text-gray-800 dark:text-white mb-6">Form Elements</h2>
        
        <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
          {[
            { type: 'text', label: 'Text Input', icon: Type },
            { type: 'email', label: 'Email', icon: Mail },
            { type: 'dropdown', label: 'Dropdown', icon: List },
            { type: 'checkbox', label: 'Checkbox', icon: CheckSquare },
            { type: 'radio', label: 'Radio Button', icon: CircleDot },
            { type: 'file', label: 'Upload File', icon: Upload },
            { type: 'date', label: 'Date', icon: Calendar },
          ].map((item) => (
            <button
              key={item.type}
              onClick={() => addField(item.type)}
              className="flex items-center w-full p-3 border
                bg-gray-50 border-gray-200 text-gray-700 hover:bg-blue-50 hover:border-blue-700 
                dark:bg-slate-800/40 dark:border-slate-700 dark:text-gray-200 
                dark:hover:bg-blue-600/20 dark:hover:border-blue-500/50 dark:hover:shadow-[0_0_15px_rgba(59,130,246,0.1)] rounded-lg transition-all duration-200 group hover:cursor-pointer"
            >
              <item.icon className="w-5 h-5 mr-3 text-gray-500 dark:text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400" />
              {item.label}
            </button>
          ))}
        </div>
      </div>}

      {/* CENTER CANVAS: Live Preview Area */}
      {/* min-w-0 prevents flexbox from collapsing the canvas to 0 width */}
      <div className={`flex-1 min-w-0 p-4 lg:p-8 overflow-y-auto relative ${isPreviewing ? 'max-w-4xl mx-auto w-full' : ''}`}>
        <div className="max-w-3xl mx-auto bg-white dark:bg-slate-900 rounded-xl shadow-md dark:shadow-[0_0_40px_rgba(0,0,0,0.5)] border-t-8 border-blue-600 dark:border-blue-500 dark:ring-1 dark:ring-white/5 p-6 lg:p-8 transition-colors duration-500 relative overflow-hidden mb-10">
          <div className="absolute top-0 left-0 w-full h-32 bg-linear-to-b from-blue-500/5 to-transparent pointer-events-none"></div>
          
          {/* Form Header Editable Area */}
          <div className="mb-8 border-b border-gray-200 dark:border-slate-700 pb-6 relative z-10">
            {isPreviewing ? (
              <>
                <h1 className="text-3xl lg:text-4xl font-bold text-gray-900 dark:text-white mb-3">{formSchema.title}</h1>
                {formSchema.description && <p className="text-sm lg:text-base text-gray-600 dark:text-gray-300">{formSchema.description}</p>}
              </>
            ) : <>
            <input
              type="text" 
              value={formSchema.title}
              onChange={(e) => updateFormDetails('title', e.target.value)}
              className="text-3xl lg:text-4xl font-bold w-full bg-transparent dark:bg-transparent! text-gray-900 dark:text-white focus:outline-none focus:ring-0 focus:border-b-2 focus:border-blue-500 placeholder-gray-300 dark:placeholder-gray-600 mb-3 transition-colors"
              placeholder="Form Title"
            />
            <textarea 
              value={formSchema.description}
              onChange={(e) => updateFormDetails('description', e.target.value)}
              onInput={(e) => {
                e.target.style.height = 'auto';
                e.target.style.height = e.target.scrollHeight + 'px';
              }}
              rows={1}
              className="text-sm lg:text-base text-gray-600 dark:text-gray-300 w-full bg-transparent dark:bg-transparent! focus:outline-none focus:ring-0 focus:border-b-2 focus:border-blue-500 placeholder-gray-400 dark:placeholder-gray-600 resize-none overflow-hidden transition-colors"
              placeholder="Form Description (Optional)"
            />
            </>}
          </div>

          {/* Render the added fields here */}
          <div className="space-y-6 relative z-10">
            {formSchema.fields.length === 0 ? (
              <div className="text-center py-12 border-2 border-dashed border-gray-200 dark:border-slate-700 rounded-lg text-gray-400 dark:text-gray-500">
                {isPreviewing ? 'No fields have been added to this form yet.' : 'Click an element from the sidebar to add it to your form.'}
              </div>
            ) : isPreviewing ? (
              formSchema.fields.map((field) => (
                <div key={field.id} className="space-y-2">
                  <p className="font-semibold text-gray-700 dark:text-gray-200">{field.label}{field.required && <span className="text-red-500"> *</span>}</p>
                  <FieldPreview field={field} />
                </div>
              ))
            ) : (
              /* Wrap the list in DndContext and SortableContext */
              <DndContext 
                sensors={sensors} 
                collisionDetection={closestCenter} 
                onDragEnd={handleDragEnd}
              >
                <SortableContext 
                  items={formSchema.fields.map(f => f.id)} 
                  strategy={verticalListSortingStrategy}
                >
                  {formSchema.fields.map((field) => (
                    <SortableField 
                      key={field.id} 
                      field={field} 
                      activeFieldId={activeFieldId}
                      setActiveFieldId={setActiveFieldId}
                      removeField={removeField}
                    />
                  ))}
                </SortableContext>
              </DndContext>
            )}
          </div>


          {!isPreviewing && formId && <div className="mt-10 flex justify-end gap-4 relative z-10">
            {formId && (
               <button
                 onClick={handleCopyLink}
                 className="flex items-center justify-center bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-gray-200 px-6 py-2 rounded-lg font-semibold hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors shadow-sm w-full lg:w-auto"
               >
                 {copied ? (
                   <>
                     <Check className="w-5 h-5 mr-2 text-green-500" />
                     <span className="text-green-600 dark:text-green-400">Copied!</span>
                   </>
                 ) : (
                   <>
                     <Share2 className="w-5 h-5 mr-2" />
                     Share Link
                   </>
                 )}
               </button>
             )}
          </div>
          }

        </div>
      </div>

      {/* RIGHT SIDEBAR: Properties Panel */}
      {!isPreviewing && <FieldProperties />}
      </div>
    </div>
  );
};

export default FormBuilder;