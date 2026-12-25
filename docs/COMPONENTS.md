# What exists

Written by `node scripts/index-components.mjs`; do not edit. Reuse before writing.
Props: `node scripts/index-components.mjs DataTable` prints them from the code.

## Components

- `@/app/layouts/AppLayout` AppLayout
- `@/app/layouts/AppShell` AppShell
- `@/app/layouts/AuthLayout` AuthLayout
- `@/app/layouts/shop/AccountMenu` AccountMenu
- `@/app/layouts/shop/FindOrDo` FindOrDo
- `@/app/layouts/shop/PhoneBar` PhoneBar
- `@/app/layouts/shop/TopBar` TopBar
- `@/app/providers/AppProviders` AppProviders
- `@/components/form` FormSubmitError, Form, FormActions, FormBody, Preview, FormField, FormFooter, FormGrid, FormSection, MoreFields, RepeatableFields
- `@/components/layout/backdrop` PrintedCard, ShopBackdrop
- `@/components/layout/logo` AppLogo
- `@/components/layout/navbar` Navbar, SidebarToggle, NavTrail, UserMenu
- `@/components/layout/page` PageContainer, Breadcrumb, PageHeader, PageBar
- `@/components/layout/sidebar` Sidebar, MobileSidebar, SidebarNav, SidebarProvider
- `@/components/layout/split` SplitView, DetailsPane, Facts
- `@/components/layout/tabs` SectionTabs, SwitchTabs
- `@/components/shared/confirm` ConfirmProvider
- `@/components/shared/error-boundary` ErrorBoundary
- `@/components/shared/pagination` PageNav
- `@/components/shared/receipt` Slip, SlipPart, SlipRow, SlipHead
- `@/components/shared/states` EmptyState, NoResults, ErrorState, AsyncView, OfflineBanner, StatusIllustration
- `@/components/ui/alert` Alert
- `@/components/ui/avatar` Avatar
- `@/components/ui/badge` Badge
- `@/components/ui/button` Button, IconButton
- `@/components/ui/dropdown-menu` DropdownMenu
- `@/components/ui/fields` FieldShell, CheckboxBox, Checkbox, CheckboxGroup, RadioGroup, Switch, DateControl, DatePicker, DateRangePicker, DateTimePicker, MonthPicker, YearPicker, TimePicker, AddressFields, CitySelect, CountrySelect, CountryMultiSelect, PhoneInput, StateSelect, CurrencyInput, MeasureInput, NumberInput, PercentInput, Rating, Slider, RangeSlider, ColorPicker, Dropdown, Combobox, MultiDropdown, TransferList, TreeSelect, TimezoneSelect, CurrencySelect, LanguageSelect, EmailInput, InlineEdit, Input, MaskedInput, OtpInput, PasswordInput, SearchInput, Chip, TagsInput, Textarea, FileUpload, ImageUpload, AvatarUpload, SignaturePad
- `@/components/ui/loader` ActivityLine, PageLoader, SectionLoader, Progress, ScanLoader, Spinner
- `@/components/ui/modal` Dialog, Modal, Drawer
- `@/components/ui/skeleton` Skeleton, CardSkeleton, FormSkeleton, TableSkeleton, PageSkeleton
- `@/components/ui/toast` Toaster
- `@/components/ui/tooltip` Tooltip

## Hooks

- `@/hooks` useSidebar, useConfirm, useField, usePopup, useTimeOptions, useControllableState, useDebouncedCallback, useDelayedLoading, useDisclosure, useKeyboardShortcut, useLocalStorage, useMergedRefs, useOnlineStatus, useTheme, useApplyTheme

## Utils and lib

- `@/lib/cn` cn
- `@/lib/lazy` retryImport, isChunkError
- `@/lib/locations` countryName, getCountryOptions, getStateOptions
- `@/lib/phone` isValidPhone
- `@/lib/query-client` shouldRetry, queryClient
- `@/utils/date` toIso, parts, isValidIso, todayIso, daysInMonth, addDays, addMonths, weekday, startOfMonth, formatIso, formatTyped, typedPlaceholder, parseTyped, formatMoment
- `@/utils/dom` setNativeValue, downloadCsv
- `@/utils/format-file-size` formatFileSize
- `@/utils/parse-csv` parseCsv, toCsv

## Features

- `@/features/auth`
- `@/features/customers`
- `@/features/import`
- `@/features/onboarding`
- `@/features/organization`
- `@/features/registers`
- `@/features/releases`
- `@/features/sales`
