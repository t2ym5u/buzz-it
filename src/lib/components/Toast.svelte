<script>
let { msg = "" } = $props();
</script>

<div class="toast" class:show={msg !== ''}>{msg}</div>
