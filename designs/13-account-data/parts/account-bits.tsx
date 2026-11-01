'use client';

import { CheckCircle2Icon, TriangleAlertIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import {
	blockedBody,
	blockedTitle,
	cannotUndo,
	confirmWord,
	deletedBody,
	deletedTitle,
	ownedPublisher,
	whatGoes,
	whatStays,
	type AccountState
} from './account-state';

/** For review only: whose account this is. */
export function WhoPicker({ state }: { state: AccountState }) {
	const pathname = usePathname();
	return (
		<div className="fixed end-4 bottom-16 z-50 flex gap-1 rounded-lg border bg-background p-1 text-xs shadow-sm">
			{(
				[
					['subscriber', 'Reader'],
					['owner', 'Only owner of a publisher']
				] as const
			).map(([value, label]) => (
				<Link
					key={value}
					href={`${pathname}?as=${value}`}
					onClick={state.restart}
					className={cn(
						'rounded-md px-2 py-1',
						state.who === value ? 'bg-muted font-medium' : 'text-muted-foreground'
					)}
				>
					{label}
				</Link>
			))}
		</div>
	);
}

export function WhatGoes() {
	return (
		<div className="grid gap-3 text-sm">
			<p>This removes:</p>
			<ul className="grid list-disc gap-1 ps-5">
				{whatGoes.map((line) => (
					<li key={line}>{line}</li>
				))}
			</ul>
			<p className="text-muted-foreground">{whatStays}</p>
		</div>
	);
}

export function Blocked() {
	return (
		<Alert>
			<TriangleAlertIcon />
			<AlertTitle>{blockedTitle}</AlertTitle>
			<AlertDescription>{blockedBody(ownedPublisher)}</AlertDescription>
		</Alert>
	);
}

/** Where deleting ends: signed out, with nothing left to go back to. */
export function Deleted({ state }: { state: AccountState }) {
	return (
		<main className="grid min-h-svh place-items-center p-4 text-center">
			<div className="grid max-w-sm justify-items-center gap-3">
				<CheckCircle2Icon className="size-8 text-muted-foreground" aria-hidden />
				<h1 className="text-xl font-semibold">{deletedTitle}</h1>
				<p className="text-sm text-muted-foreground">{deletedBody}</p>
				<Button variant="outline" onClick={state.restart}>
					Back to the start of this mock
				</Button>
			</div>
		</main>
	);
}

/** The confirm step: says what happens, and asks for the word before Delete works. */
export function DeleteDialog({
	state,
	open,
	onOpenChange
}: {
	state: AccountState;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const [typed, setTyped] = useState('');
	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				setTyped('');
				onOpenChange(next);
			}}
		>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>{state.blocked ? blockedTitle : 'Delete your account?'}</DialogTitle>
					<DialogDescription>
						{state.blocked ? blockedBody(ownedPublisher) : cannotUndo}
					</DialogDescription>
				</DialogHeader>
				{state.blocked ? (
					<DialogFooter>
						<Button variant="outline" onClick={() => onOpenChange(false)}>
							Close
						</Button>
					</DialogFooter>
				) : (
					<>
						<WhatGoes />
						<div className="grid gap-2">
							<Label htmlFor="confirm-delete">Type {confirmWord} to confirm</Label>
							<Input
								id="confirm-delete"
								autoComplete="off"
								value={typed}
								onChange={(event) => setTyped(event.target.value)}
							/>
						</div>
						<DialogFooter>
							<Button variant="outline" onClick={() => onOpenChange(false)}>
								Cancel
							</Button>
							<Button
								variant="destructive"
								disabled={typed.trim() !== confirmWord}
								onClick={state.confirmDelete}
							>
								Delete account
							</Button>
						</DialogFooter>
					</>
				)}
			</DialogContent>
		</Dialog>
	);
}
