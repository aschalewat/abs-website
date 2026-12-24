/* Donation settings. Only public Stripe Payment Link URLs belong here.
   NEVER put Stripe secret keys (sk_..., rk_...) in this repository. */
window.ABS_DONATE = {
  // Payment Link where the donor types any amount ("Customers choose what to pay").
  customAmountLink: '',
  // One Payment Link per preset amount (fixed price, one-time). Leave empty to hide.
  presets: [
    { amount: 10, label: '$10', link: '' },
    { amount: 25, label: '$25', link: '' },
    { amount: 50, label: '$50', link: '' },
    { amount: 100, label: '$100', link: '' }
  ]
};
