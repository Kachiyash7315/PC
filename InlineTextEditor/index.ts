import { IInputs, IOutputs } from "./generated/ManifestTypes";

export class InlineTextEditor implements ComponentFramework.StandardControl<IInputs, IOutputs> {
    private _context: ComponentFramework.Context<IInputs>;
    private _notifyOutputChanged: () => void;
    private _container: HTMLDivElement;
    private _currentValue: string;
    private _originalValue: string;
    private _isEditing = false;
    private _isSaving = false;

    // UI Elements
    private _mainContainer: HTMLDivElement;
    private _displayElement: HTMLDivElement;
    private _inputElement: HTMLTextAreaElement;
    private _controlsContainer: HTMLDivElement;
    private _saveButton: HTMLButtonElement;
    private _cancelButton: HTMLButtonElement;
    private _loadingElement: HTMLDivElement;
    private _errorElement: HTMLDivElement;

    constructor() {
        // Empty constructor
    }

    public init(
        context: ComponentFramework.Context<IInputs>,
        notifyOutputChanged: () => void,
        state: ComponentFramework.Dictionary,
        container: HTMLDivElement
    ): void {
        this._context = context;
        this._notifyOutputChanged = notifyOutputChanged;
        this._container = container;
        
        this._currentValue = context.parameters.textValue.raw || "";
        this._originalValue = this._currentValue;

        this.createUI();
        this.updateDisplay();
    }

    private createUI(): void {
        // Main container
        this._mainContainer = document.createElement("div");
        this._mainContainer.className = "inline-text-editor";

        // Display element (shown when not editing)
        this._displayElement = document.createElement("div");
        this._displayElement.className = "inline-text-display";
        this._displayElement.addEventListener("click", this.startEditing.bind(this));

        // Input element (shown when editing)
        this._inputElement = document.createElement("textarea");
        this._inputElement.className = "inline-text-input";
        this._inputElement.style.display = "none";
        this._inputElement.addEventListener("keydown", this.handleKeyDown.bind(this));
        this._inputElement.addEventListener("input", this.handleInputChange.bind(this));
        this._inputElement.addEventListener("blur", this.handleBlur.bind(this));

        // Controls container
        this._controlsContainer = document.createElement("div");
        this._controlsContainer.className = "inline-text-controls";
        this._controlsContainer.style.display = "none";

        // Save button
        this._saveButton = document.createElement("button");
        this._saveButton.className = "inline-text-button save";
        this._saveButton.textContent = "Save";
        this._saveButton.addEventListener("click", this.saveChanges.bind(this));

        // Cancel button
        this._cancelButton = document.createElement("button");
        this._cancelButton.className = "inline-text-button cancel";
        this._cancelButton.textContent = "Cancel";
        this._cancelButton.addEventListener("click", this.cancelEditing.bind(this));

        // Loading element
        this._loadingElement = document.createElement("div");
        this._loadingElement.className = "inline-text-loading";
        this._loadingElement.style.display = "none";
        this._loadingElement.innerHTML = '<div class="inline-text-spinner"></div>Saving...';

        // Error element
        this._errorElement = document.createElement("div");
        this._errorElement.className = "inline-text-error";
        this._errorElement.style.display = "none";

        // Assemble UI
        this._controlsContainer.appendChild(this._saveButton);
        this._controlsContainer.appendChild(this._cancelButton);
        this._controlsContainer.appendChild(this._loadingElement);

        this._mainContainer.appendChild(this._displayElement);
        this._mainContainer.appendChild(this._inputElement);
        this._mainContainer.appendChild(this._controlsContainer);
        this._mainContainer.appendChild(this._errorElement);

        this._container.appendChild(this._mainContainer);
    }

    private updateDisplay(): void {
        const displayText = this._currentValue || "Click to edit";
        this._displayElement.textContent = displayText;
        
        if (!this._currentValue) {
            this._displayElement.classList.add("empty");
        } else {
            this._displayElement.classList.remove("empty");
        }
    }

    private startEditing(): void {
        if (this._isEditing || this._isSaving) return;

        this._isEditing = true;
        this._originalValue = this._currentValue;
        
        this._inputElement.value = this._currentValue;
        
        // Switch UI to editing mode
        this._displayElement.style.display = "none";
        this._inputElement.style.display = "block";
        this._controlsContainer.style.display = "flex";
        
        // Focus and select text
        this._inputElement.focus();
        this._inputElement.select();
        
        this.hideError();
    }

    private cancelEditing(): void {
        if (this._isSaving) return;

        this._currentValue = this._originalValue;
        this._inputElement.value = this._currentValue;
        this.stopEditing();
        this._notifyOutputChanged();
    }

    private stopEditing(): void {
        this._isEditing = false;
        
        // Switch UI back to display mode
        this._displayElement.style.display = "block";
        this._inputElement.style.display = "none";
        this._controlsContainer.style.display = "none";
        
        this.updateDisplay();
        this.hideError();
    }

    private handleKeyDown(event: KeyboardEvent): void {
        if (event.key === "Escape") {
            this.cancelEditing();
        } else if (event.key === "Enter" && event.ctrlKey) {
            event.preventDefault();
            this.saveChanges();
        }
    }

    private handleInputChange(): void {
        this._currentValue = this._inputElement.value;
    }

    private handleBlur(): void {
        // Auto-save on blur (when user clicks away or tabs out)
        if (this._isEditing && !this._isSaving) {
            // Small delay to allow for button clicks (Save/Cancel)
            setTimeout(() => {
                if (this._isEditing && !this._isSaving) {
                    this.saveChanges();
                }
            }, 100);
        }
    }

    private async saveChanges(): Promise<void> {
        if (this._isSaving) return;

        try {
            this._isSaving = true;
            this.showLoading();
            
            // Update the bound property
            this._notifyOutputChanged();
            
            // Always try API call for testing
            await this.callCustomPostAPI(
                this._context.parameters.recordId?.raw || 'test-id',
                this._context.parameters.entityName?.raw || 'account', 
                this._context.parameters.fieldName?.raw || 'description',
                this._currentValue
            );
            
            // If Dataverse parameters are provided, update the record
            if (this.shouldUpdateDataverse()) {
                await this.updateDataverseRecord();
            }
            
            this.stopEditing();
            
        } catch (error) {
            this.showError(`Failed to save: ${error}`);
        } finally {
            this._isSaving = false;
            this.hideLoading();
        }
    }

    private shouldUpdateDataverse(): boolean {
        return !!(
            this._context.parameters.recordId?.raw &&
            this._context.parameters.entityName?.raw &&
            this._context.parameters.fieldName?.raw
        );
    }

    private async updateDataverseRecord(): Promise<void> {
        if (!this._context.webAPI) {
            throw new Error("WebAPI is not available");
        }

        const recordId = this._context.parameters.recordId.raw!;
        const entityName = this._context.parameters.entityName.raw!;
        const fieldName = this._context.parameters.fieldName.raw!;

        const updateData: Record<string, string> = {};
        updateData[fieldName] = this._currentValue;

        try {
            await this._context.webAPI.updateRecord(entityName, recordId, updateData);
        } catch (error) {
            throw new Error(`Dataverse update failed: ${error}`);
        }
    }

    private async callCustomPostAPI(recordId: string, entityName: string, fieldName: string, value: string): Promise<void> {
        try {
            console.log('🚀 Starting API call...', { recordId, entityName, fieldName, value });
            
            // Custom POST API call - create a custom entity record for tracking
            const apiPayload = {
                [`crdd2_recordid`]: recordId,
                [`crdd2_entityname`]: entityName,
                [`crdd2_fieldname`]: fieldName,
                [`crdd2_value`]: value,
                [`crdd2_timestamp`]: new Date().toISOString(),
                [`crdd2_userid`]: this._context.userSettings.userId
            };

            console.log('📦 API Payload:', apiPayload);

            // Use Dataverse WebAPI to create a record in custom tracking entity
            // Replace 'crdd2_inlineedits' with your actual custom entity name
            const result = await this._context.webAPI.createRecord('crdd2_inlineedits', apiPayload);
            
            console.log('✅ Custom API call successful:', result);
            
            // Show success message to user
            this.showSuccessMessage('Changes tracked successfully!');
            
        } catch (error) {
            console.error('❌ Custom POST API call failed:', error);
            
            // Show error to user for debugging
            this.showError(`API tracking failed: ${error}`);
            
            // Try fallback API call using fetch
            await this.fallbackAPICall(recordId, entityName, fieldName, value);
        }
    }

    private async fallbackAPICall(recordId: string, entityName: string, fieldName: string, value: string): Promise<void> {
        try {
            console.log('🔄 Trying fallback API call...');
            
            const apiPayload = {
                'crdd2_employeename': value,  // Fixed: lowercase field name
                // 'crdd2_recordid': recordId,
                // 'crdd2_entityname': entityName,
                // 'crdd2_fieldname': fieldName,
                // 'crdd2_timestamp': new Date().toISOString()
            };

            // Fixed: singular entity name (crdd2_employee, not crdd2_employees)
            const apiUrl = 'https://yash-test.crm4.dynamics.com/api/data/v9.2/crdd2_employees';
            
            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiIsIng1dCI6InJ0c0ZULWItN0x1WTdEVlllU05LY0lKN1ZuYyIsImtpZCI6InJ0c0ZULWItN0x1WTdEVlllU05LY0lKN1ZuYyJ9.eyJhdWQiOiJodHRwczovL3lhc2gtdGVzdC5jcm00LmR5bmFtaWNzLmNvbS8iLCJpc3MiOiJodHRwczovL3N0cy53aW5kb3dzLm5ldC81NTZlNmIxZi1iNDlkLTQyNzgtOGJhZi1kYjA2ZWVlZmM4ZTkvIiwiaWF0IjoxNzYzOTgwOTQzLCJuYmYiOjE3NjM5ODA5NDMsImV4cCI6MTc2Mzk4NjI3OSwiYWNjdCI6MCwiYWNyIjoiMSIsImFpbyI6IkFYUUFpLzhhQUFBQUFQZ2M0QVROMHdhV3prdGdnWDc0cFFJam10Q24vNk5oN0Vka2pDRWswUVlTOVpIdHo3N2hOaFVZeW9FK25UMkp4N3krK1U5UUxPQjlRb1NJUG1nanVqVFFtN3RDWkE4blpIdEtKQlNEQVI2dmdmeDlkaUhXUS9HKzlKQURLL3R5bER3U09pQ244MkdLdTVFYW1uTm1DUT09IiwiYW1yIjpbInB3ZCIsIndpYSIsIm1mYSJdLCJhcHBpZCI6ImE4ZjdhNjVjLWY1YmEtNDg1OS1iMmQ2LWRmNzcyYzI2NGU5ZCIsImFwcGlkYWNyIjoiMCIsImZhbWlseV9uYW1lIjoiS2FjaGkiLCJnaXZlbl9uYW1lIjoiWWFzaCIsImlkdHlwIjoidXNlciIsImlwYWRkciI6IjE2Ny4xMDMuMTE4LjExOSIsImxvZ2luX2hpbnQiOiJPLkNpUTFZV1JoWkdFeVpTMDNNREl5TFRRM1lXRXRPVFZsTXkwMk1EWmxNVFkwTm1OaE5UQVNKRFUxTm1VMllqRm1MV0kwT1dRdE5ESTNPQzA0WW1GbUxXUmlNRFpsWldWbVl6aGxPUm9aZVdGemFDNXJZV05vYVVCaGRHeGhjMk52Y0dOdkxtTnZiU0FwIiwibmFtZSI6Illhc2ggS2FjaGkiLCJvaWQiOiI1YWRhZGEyZS03MDIyLTQ3YWEtOTVlMy02MDZlMTY0NmNhNTAiLCJvbnByZW1fc2lkIjoiUy0xLTUtMjEtMjUwMzI0OTkwNS0yODA1ODUzMTE5LTIwODQ4NDgyMTMtNTQ3MTE0IiwicHVpZCI6IjEwMDMyMDAzOEI5NDk1ODAiLCJyaCI6IjEuQVJBQUgydHVWWjIwZUVLTHI5c0c3dV9JNlFjQUFBQUFBQUFBd0FBQUFBQUFBQUFRQUU0UUFBLiIsInNjcCI6InVzZXJfaW1wZXJzb25hdGlvbiIsInNpZCI6IjAwYWI4YTI5LWFlMTctZjFmZC02ZmMzLWEyMmM1MGYxN2ZlYiIsInN1YiI6IjZvY1QtS1dVMVNpZ2VrZk93aDZ2eXNJWWtuX0J2YXMtU3g5bTFqV0Zfb2ciLCJ0ZW5hbnRfcmVnaW9uX3Njb3BlIjoiRVUiLCJ0aWQiOiI1NTZlNmIxZi1iNDlkLTQyNzgtOGJhZi1kYjA2ZWVlZmM4ZTkiLCJ1bmlxdWVfbmFtZSI6Inlhc2gua2FjaGlAYXRsYXNjb3Bjby5jb20iLCJ1cG4iOiJ5YXNoLmthY2hpQGF0bGFzY29wY28uY29tIiwidXRpIjoidTQ0bTFXQ2VEMEtXdTNOei1wMVhBQSIsInZlciI6IjEuMCIsIndpZHMiOlsiYjc5ZmJmNGQtM2VmOS00Njg5LTgxNDMtNzZiMTk0ZTg1NTA5Il0sInhtc19hY3RfZmN0IjoiMyA1IiwieG1zX2Z0ZCI6ImZtUk42NHlqcl9XR1E5N0lQbVpjWXdfNU0wQTI5Wjl6d2drX1k4M29VMllCWlhWeWIzQmxkMlZ6ZEMxa2MyMXoiLCJ4bXNfaWRyZWwiOiIxIDI4IiwieG1zX3N1Yl9mY3QiOiIzIDQifQ.kc89G3ggv7I3xpGHGwDOyiUfp-8mMo817blRox2bvW521QkQc84UxVLQwOmqywTw7oc603BtFLyOxb50lau91_iGquMBhZNRpRpmLJMNiHcVut6Ve2u-aypqbzj6Dvd7r7OEmFw0r5ViVmoIEYTkjCn3-eoAAuAiD4ubg3TJPu5ERQDrNDhBwBpGZSElsThuDLWNavzVawPkL6f6lg3hdjSUbti_wWIPpTUnIM8IJHc5Mw5DGo9iIHT_hNlK6XAZJOn1FAJobfGr0yw0mx5ha4tJM1ENVhEUzb7-Q8B2TyMgnnoZ_FpzV_JFPXVWfT8zC8c_k-akCKPDieqC-p7pcg`,
                    'Content-Type': 'application/json',
                    'OData-MaxVersion': '4.0',
                    'OData-Version': '4.0',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(apiPayload)
            });

            if (!response.ok) {
                throw new Error(`Fallback API failed: ${response.status}`);
            }

            const result = await response.json();
            console.log('✅ Fallback API call successful:', result);
            
        } catch (error) {
            console.error('❌ Fallback API also failed:', error);
        }
    }

    private showSuccessMessage(message: string): void {
        // Create temporary success element
        const successElement = document.createElement('div');
        successElement.textContent = message;
        successElement.style.cssText = `
            color: #107C10;
            font-size: 12px;
            margin-top: 4px;
            display: block;
        `;
        
        this._mainContainer.appendChild(successElement);
        
        // Remove after 3 seconds
        setTimeout(() => {
            if (successElement.parentNode) {
                successElement.parentNode.removeChild(successElement);
            }
        }, 3000);
    }

    private showLoading(): void {
        this._loadingElement.style.display = "flex";
        this._saveButton.disabled = true;
        this._cancelButton.disabled = true;
        this._inputElement.disabled = true;
    }

    private hideLoading(): void {
        this._loadingElement.style.display = "none";
        this._saveButton.disabled = false;
        this._cancelButton.disabled = false;
        this._inputElement.disabled = false;
    }

    private showError(message: string): void {
        this._errorElement.textContent = message;
        this._errorElement.style.display = "block";
        
        // Auto-hide error after 5 seconds
        setTimeout(() => this.hideError(), 5000);
    }

    private hideError(): void {
        this._errorElement.style.display = "none";
    }

    public updateView(context: ComponentFramework.Context<IInputs>): void {
        this._context = context;
        
        // Update current value if it changed externally
        const newValue = context.parameters.textValue.raw || "";
        if (newValue !== this._currentValue && !this._isEditing) {
            this._currentValue = newValue;
            this._originalValue = newValue;
            this.updateDisplay();
        }
    }

    public getOutputs(): IOutputs {
        return {
            textValue: this._currentValue
        };
    }

    public destroy(): void {
        // Clean up event listeners
        if (this._displayElement) {
            this._displayElement.removeEventListener("click", this.startEditing.bind(this));
        }
        if (this._inputElement) {
            this._inputElement.removeEventListener("keydown", this.handleKeyDown.bind(this));
            this._inputElement.removeEventListener("input", this.handleInputChange.bind(this));
            this._inputElement.removeEventListener("blur", this.handleBlur.bind(this));
        }
        if (this._saveButton) {
            this._saveButton.removeEventListener("click", this.saveChanges.bind(this));
        }
        if (this._cancelButton) {
            this._cancelButton.removeEventListener("click", this.cancelEditing.bind(this));
        }
    }
}
