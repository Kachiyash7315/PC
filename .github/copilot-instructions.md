# Inline Text Editor PCF Component - Copilot Instructions

This workspace contains a PowerApps Component Framework (PCF) control for inline text editing with Dataverse integration.

## Project Structure
- `InlineTextEditor/`: Main component code
  - `index.ts`: TypeScript component implementation
  - `css/InlineTextEditor.css`: Component styling
  - `ControlManifest.Input.xml`: PCF manifest configuration
- `package.json`: Node.js dependencies and build scripts
- `tsconfig.json`: TypeScript configuration
- `.github/`: GitHub-specific files including this instruction file

## Development Commands
- `npm install`: Install dependencies
- `npm run build`: Build the component
- `npm start`: Launch test harness at http://localhost:8181
- `pac pcf push`: Deploy to Dataverse environment (requires authentication)

## Key Features
- Click-to-edit inline text editing
- Dataverse WebAPI integration for automatic record updates
- Keyboard shortcuts (Ctrl+Enter to save, Escape to cancel)
- Loading states and error handling
- Fully typed with TypeScript

## Component Properties
- `textValue`: Bound text field (required)
- `recordId`, `entityName`, `fieldName`: Optional Dataverse integration parameters

## Testing
The component can be tested in the PCF test harness (npm start) or deployed to a Dataverse environment for full WebAPI functionality testing.

## Best Practices
- Always build (`npm run build`) before testing changes
- Use TypeScript strict typing
- Follow PCF framework patterns for lifecycle management
- Test both standalone and Dataverse-connected scenarios