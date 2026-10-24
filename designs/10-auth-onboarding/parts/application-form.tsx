'use client';

// The publisher application: three required answers and two optional ones.
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { cadences, categories, type AuthFlow } from './auth-flow';

export function ApplicationForm({ flow }: { flow: AuthFlow }) {
	return (
		<form
			className="grid gap-5"
			onSubmit={(event) => {
				event.preventDefault();
				flow.apply();
			}}
		>
			<div className="grid gap-2">
				<Label htmlFor="publisher-name">Publisher name</Label>
				<Input
					id="publisher-name"
					value={flow.name}
					onChange={(event) => flow.setName(event.target.value)}
					required
					placeholder="Alder & Oak"
				/>
				<p className="text-xs text-muted-foreground">Shown on every promotion you send.</p>
			</div>
			<div className="grid gap-5 sm:grid-cols-2">
				<div className="grid gap-2">
					<Label htmlFor="category">Category</Label>
					<Select
						value={flow.category || null}
						onValueChange={(value) => typeof value === 'string' && flow.setCategory(value)}
					>
						<SelectTrigger id="category" className="w-full">
							{flow.category || 'Choose one'}
						</SelectTrigger>
						<SelectContent>
							{categories.map((category) => (
								<SelectItem key={category} value={category}>
									{category}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
				<div className="grid gap-2">
					<Label htmlFor="cadence">How often (optional)</Label>
					<Select
						value={flow.cadence || null}
						onValueChange={(value) => typeof value === 'string' && flow.setCadence(value)}
					>
						<SelectTrigger id="cadence" className="w-full">
							{flow.cadence || 'Choose one'}
						</SelectTrigger>
						<SelectContent>
							{cadences.map((cadence) => (
								<SelectItem key={cadence} value={cadence}>
									{cadence}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
			</div>
			<div className="grid gap-2">
				<Label htmlFor="website">Website (optional)</Label>
				<Input
					id="website"
					type="url"
					value={flow.website}
					onChange={(event) => flow.setWebsite(event.target.value)}
					placeholder="https://"
				/>
			</div>
			<div className="grid gap-2">
				<Label htmlFor="about">What will you publish?</Label>
				<Textarea
					id="about"
					value={flow.about}
					onChange={(event) => flow.setAbout(event.target.value)}
					rows={3}
					required
				/>
			</div>
			<div className="flex items-center justify-between gap-3">
				<Button type="button" variant="ghost" onClick={() => flow.setStage('persona')}>
					Back
				</Button>
				<Button type="submit" disabled={!flow.canApply}>
					Send application
				</Button>
			</div>
		</form>
	);
}
