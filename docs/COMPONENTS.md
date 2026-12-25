# What exists

Written by `node scripts/index-components.mjs`; do not edit. Reuse before writing.
Props: `node scripts/index-components.mjs DataTable` prints them from the code.

## Components

- `@/app/layouts/AppLayout` AppLayout
- `@/app/layouts/AppShell` AppShell
- `@/app/layouts/AuthLayout` AuthLayout
- `@/app/layouts/shop/PageSearch` PageSearch
- `@/app/layouts/shop/ShopMenu` ShopMenu
- `@/app/layouts/shop/ShopRail` ShopRail
- `@/app/layouts/shop/ShopTopbar` ShopTopbar
- `@/app/providers/AppProviders` AppProviders
- `@/components/form` FormSubmitError, Form, FormActions, FormField, FormFooter, FormSection, RepeatableFields
- `@/components/layout/logo` AppLogo
- `@/components/layout/navbar` Navbar, SidebarToggle, MobileMenuButton, NavTrail, NavbarSearch, UserMenu, NotificationMenu
- `@/components/layout/page` PageContainer, Breadcrumb, PageHeader, PageToolbar
- `@/components/layout/sidebar` Sidebar, MobileSidebar, SidebarNav, SidebarProvider
- `@/components/shared/confirm` ConfirmProvider
- `@/components/shared/error-boundary` ErrorBoundary
- `@/components/shared/pagination` PageNav
- `@/components/shared/states` EmptyState, NoResults, ErrorState, AsyncView, OfflineBanner, StatusIllustration
- `@/components/ui/alert` Alert
- `@/components/ui/avatar` Avatar
- `@/components/ui/badge` Badge
- `@/components/ui/button` Button, IconButton
- `@/components/ui/dropdown-menu` DropdownMenu
- `@/components/ui/fields` FieldShell, CheckboxBox, Checkbox, CheckboxGroup, RadioGroup, Switch, DateControl, DatePicker, DateRangePicker, DateTimePicker, MonthPicker, YearPicker, TimePicker, AddressFields, CitySelect, CountrySelect, CountryMultiSelect, PhoneInput, StateSelect, CurrencyInput, MeasureInput, NumberInput, PercentInput, Rating, Slider, RangeSlider, ColorPicker, Dropdown, Combobox, MultiDropdown, TransferList, TreeSelect, TimezoneSelect, CurrencySelect, LanguageSelect, EmailInput, InlineEdit, Input, MaskedInput, OtpInput, PasswordInput, SearchInput, Chip, TagsInput, Textarea, FileUpload, ImageUpload, AvatarUpload, SignaturePad
- `@/components/ui/loader` PageLoader, SectionLoader, LoadingOverlay, TopProgressBar, Progress, Spinner
- `@/components/ui/modal` Dialog, Modal, Drawer
- `@/components/ui/skeleton` Skeleton, TextSkeleton, CardSkeleton, FormSkeleton, TableSkeleton, PageSkeleton
- `@/components/ui/toast` Toaster
- `@/components/ui/tooltip` Tooltip

## Hooks

- `@/hooks` useSidebar, useConfirm, useField, usePopup, useTimeOptions, useControllableState, useDebouncedCallback, useDelayedLoading, useDisclosure, useKeyboardShortcut, useLocalStorage, useMergedRefs, useOnlineStatus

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
- `@/features/import`
- `@/features/onboarding`
- `@/features/organization`
- `@/features/registers`
