'use client';

// A question that has to be answered: like `Dialog`, but announced as an alert, and a click outside
// doesn't close it.
import * as React from 'react';
import { AlertDialog as AlertDialogPrimitive } from '@base-ui/react/alert-dialog';
import { cn } from 'cn';

import { Button } from '@/components/ui/button';
import {
	DialogDescription as AlertDialogDescription,
	DialogFooter as AlertDialogFooter,
	DialogHeader as AlertDialogHeader,
	DialogOverlay,
	DialogTitle as AlertDialogTitle
} from '@/components/ui/dialog';
import { useInertBehind } from '@/components/ui/use-inert-behind';

function AlertDialog({ ...props }: AlertDialogPrimitive.Root.Props) {
	return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />;
}

function AlertDialogContent({ className, ...props }: AlertDialogPrimitive.Popup.Props) {
	const inertBehind = useInertBehind();
	return (
		<AlertDialogPrimitive.Portal data-slot="alert-dialog-portal">
			<DialogOverlay />
			<AlertDialogPrimitive.Popup
				data-slot="alert-dialog-content"
				className={cn(
					'fixed start-1/2 top-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-6 rounded-xl bg-popover p-6 text-sm text-popover-foreground ring-1 ring-foreground/10 duration-100 outline-none sm:max-w-md rtl:translate-x-1/2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
					className
				)}
				{...props}
				ref={inertBehind}
			/>
		</AlertDialogPrimitive.Portal>
	);
}

function AlertDialogCancel({ ...props }: AlertDialogPrimitive.Close.Props) {
	return (
		<AlertDialogPrimitive.Close
			data-slot="alert-dialog-cancel"
			render={<Button variant="outline" />}
			{...props}
		/>
	);
}

export {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle
};
