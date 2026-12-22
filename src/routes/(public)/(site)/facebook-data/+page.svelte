<!-- Meta's "Data Deletion Instructions URL" for Facebook Login (north-client web/legal/facebook.templ). -->
<script lang="ts">
	import LegalDocument from '#lib/features/legal/LegalDocument.svelte';
	import LegalSection from '#lib/features/legal/LegalSection.svelte';
	import { contactEmail } from '#lib/features/legal/legal.js';
	import PageTitle from '#lib/features/landing/PageTitle.svelte';
</script>

<PageTitle title="Facebook data" />

<LegalDocument title="Your Facebook data in Rumosol">
	<p class="lead">
		Rumosol uses Facebook only to find friends of yours who are already
		here. You choose to connect it from Friends, and you can take it
		away again at any time.
	</p>
	<LegalSection heading="What Rumosol keeps">
		<p>
			Your Facebook account's app-scoped ID, linked to your Rumosol
			account, so friends who connect later can find you. Nothing else:
			not your name or photo from Facebook, not your friends list, and
			not the access token Facebook hands over while you connect. That
			token is used once to read which of your friends use Rumosol and is
			then thrown away.
		</p>
		<p>
			The Rumosol accounts that a connection found are kept for one hour
			so you can follow them, then deleted.
		</p>
	</LegalSection>
	<LegalSection heading="How to delete it">
		<ol>
			<li>
				Sign in to Rumosol, open <a href="/app/friends">Friends</a>, and
				choose <strong>Disconnect Facebook</strong>. The link and any
				results are deleted at once.
			</li>
			<li>
				Or delete your Rumosol account under
				<a href="/app/settings">Settings</a>, which deletes everything,
				including the Facebook link.
			</li>
			<li>
				You can also remove Rumosol from Facebook itself, under
				Settings &amp; privacy → Settings → Apps and websites. Rumosol
				then cannot read anything new from Facebook; disconnect in Rumosol
				as well to delete the link it holds.
			</li>
		</ol>
		<p>
			If you cannot sign in, write to {contactEmail} from the address
			on your account and we will delete it for you.
		</p>
	</LegalSection>
</LegalDocument>
