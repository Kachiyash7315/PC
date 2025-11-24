# Inline Text Editor PCF Component

A PowerApps Component Framework (PCF) control that provides inline text editing capabilities with automatic Dataverse integration.

## Features

- **Inline Editing**: Click-to-edit functionality with intuitive UI
- **Dataverse Integration**: Automatically saves changes to specified Dataverse table fields
- **Keyboard Shortcuts**: 
  - `Ctrl+Enter`: Save changes
  - `Escape`: Cancel editing
- **Visual Feedback**: Loading states, error handling, and hover effects
- **Responsive Design**: Works across different screen sizes
- **Accessibility**: Proper focus management and keyboard navigation

## How It Works

The component displays text in a read-only format. When clicked, it switches to an editable textarea with Save/Cancel buttons. Changes can be saved to both the bound field and optionally to a Dataverse record.

### Properties

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `textValue` | SingleLine.Text | Yes | The bound text value to display and edit |
| `recordId` | SingleLine.Text | No | GUID of the Dataverse record to update |
| `entityName` | SingleLine.Text | No | Logical name of the Dataverse entity |
| `fieldName` | SingleLine.Text | No | Logical name of the field to update |

## Usage Scenarios

### 1. Simple Bound Field Editing
Use with just the `textValue` property for basic inline editing without Dataverse updates.

### 2. Dataverse Record Updates
Provide all four properties to enable automatic saving to Dataverse:
- `textValue`: The field to bind to
- `recordId`: ID of the record (e.g., from a related field)
- `entityName`: Entity logical name (e.g., "account", "contact")
- `fieldName`: Field logical name (e.g., "description", "name")

### 3. Example Dataverse Entities

The component works with any Dataverse table. Common examples:

**Account Entity (`account`)**
- Fields: `name`, `description`, `websiteurl`, `telephone1`

**Contact Entity (`contact`)**
- Fields: `firstname`, `lastname`, `jobtitle`, `description`

**Custom Entity (`new_project`)**
- Fields: `new_name`, `new_description`, `new_notes`

## Development

### Prerequisites
- Node.js (v14 or later)
- PowerApps CLI (`pac`)
- .NET SDK (for PowerApps CLI)

### Building the Component

```powershell
# Install dependencies
npm install

# Build the component
npm run build

# Start test harness
npm start
```

### Testing
1. Run `npm start` to launch the test harness
2. Navigate to `http://localhost:8181`
3. Test the inline editing functionality
4. Verify save/cancel behaviors

### Deployment
1. Build the component with `npm run build`
2. Create a solution file using `pac solution init`
3. Add the component to your solution
4. Build and import to your Dataverse environment

## Technical Details

### Component Structure
- **TypeScript**: Main component logic in `index.ts`
- **CSS**: Styling in `css/InlineTextEditor.css`
- **Manifest**: Configuration in `ControlManifest.Input.xml`

### Key Features Implementation
- **Event Handling**: Click, keyboard, and input events
- **State Management**: Edit mode, loading states, error handling
- **WebAPI Integration**: Dataverse record updates using context.webAPI
- **Type Safety**: Full TypeScript support with generated manifest types

### Browser Support
- Modern browsers supporting ES6+
- IE11 support through PCF framework polyfills

## Customization

### Styling
Modify `css/InlineTextEditor.css` to customize appearance:
- Colors and themes
- Font sizes and families
- Spacing and layout
- Animation effects

### Behavior
Extend `index.ts` to add:
- Validation logic
- Custom save behaviors
- Additional keyboard shortcuts
- Multi-line support options

## Troubleshooting

### Common Issues

1. **WebAPI Not Available**: Ensure the component is used in a Dataverse environment
2. **Save Failures**: Check field permissions and data types
3. **Display Issues**: Verify CSS file is included in manifest resources

### Debugging
- Use browser developer tools to inspect component DOM
- Check console for error messages
- Test in PCF test harness before deployment

## License

This project is provided as-is for educational and development purposes.