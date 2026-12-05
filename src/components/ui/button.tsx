import { cva, type VariantProps } from 'class-variance-authority';
import { Platform, Pressable } from 'react-native';
import { TextClassContext } from '@/components/ui/text';
import { cn } from '@/lib/utils';

// NOTE: group-* is not supported yet by Uniwind

const buttonVariants = cva(
	cn(
		'group shrink-0 flex-row items-center justify-center gap-2 rounded-md shadow-none',
		Platform.select({
			web: "whitespace-nowrap outline-none transition-all focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
		}),
	),
	{
		variants: {
			variant: {
				default: cn(
					'bg-primary shadow-sm shadow-black/5 active:bg-primary/90',
					Platform.select({ web: 'hover:bg-primary/90' }),
				),
				destructive: cn(
					'bg-destructive shadow-sm shadow-black/5 active:bg-destructive/90 dark:bg-destructive/60',
					Platform.select({
						web: 'hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40',
					}),
				),
				outline: cn(
					'border border-border bg-background shadow-sm shadow-black/5 active:bg-secondary dark:border-input dark:bg-input/30 dark:active:bg-input/50',
					Platform.select({
						web: 'hover:bg-secondary dark:hover:bg-input/50',
					}),
				),
				secondary: cn(
					'bg-secondary shadow-sm shadow-black/5 active:bg-secondary/80',
					Platform.select({ web: 'hover:bg-secondary/80' }),
				),
				ghost: cn(
					'active:bg-secondary dark:active:bg-secondary/50',
					Platform.select({ web: 'hover:bg-secondary dark:hover:bg-secondary/50' }),
				),
				link: '',
			},
			size: {
				default: cn('h-10 px-4 py-2 sm:h-9', Platform.select({ web: 'has-[>svg]:px-3' })),
				sm: cn('h-9 gap-1.5 rounded-md px-3 sm:h-8', Platform.select({ web: 'has-[>svg]:px-2.5' })),
				lg: cn('h-11 rounded-md px-6 sm:h-10', Platform.select({ web: 'has-[>svg]:px-4' })),
				icon: 'h-10 w-10 sm:h-9 sm:w-9',
			},
		},
		defaultVariants: {
			variant: 'default',
			size: 'default',
		},
	},
);

const buttonTextVariants = cva(
	cn(
		'text-sm font-medium text-foreground',
		Platform.select({ web: 'pointer-events-none transition-colors' }),
	),
	{
		variants: {
			variant: {
				default: 'text-primary-foreground',
				destructive: 'text-destructive-foreground',
				outline: cn(
					'group-active:text-secondary-foreground',
					Platform.select({ web: 'group-hover:text-secondary-foreground' }),
				),
				secondary: 'text-secondary-foreground',
				ghost: 'group-active:text-secondary-foreground',
				link: cn(
					'text-primary group-active:underline',
					Platform.select({ web: 'underline-offset-4 hover:underline group-hover:underline' }),
				),
			},
			size: {
				default: '',
				sm: '',
				lg: '',
				icon: '',
			},
		},
		defaultVariants: {
			variant: 'default',
			size: 'default',
		},
	},
);

type ButtonProps = React.ComponentProps<typeof Pressable> &
	React.RefAttributes<typeof Pressable> &
	VariantProps<typeof buttonVariants>;

function Button({ className, variant, size, ...props }: ButtonProps) {
	return (
		<TextClassContext.Provider value={buttonTextVariants({ variant, size })}>
			<Pressable
				className={cn(props.disabled && 'opacity-50', buttonVariants({ variant, size }), className)}
				role="button"
				{...props}
			/>
		</TextClassContext.Provider>
	);
}

export type { ButtonProps };
export { Button, buttonTextVariants, buttonVariants };
