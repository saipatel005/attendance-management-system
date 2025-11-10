<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Faculty Login | Attendance System</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>

<body class="bg-gray-100 flex items-center justify-center min-h-screen">
  <div class="bg-white p-8 rounded-xl shadow-md w-full max-w-sm text-center">
    <h1 class="text-3xl font-bold text-green-700 mb-4">👩‍🏫 Faculty Login</h1>
    <p class="text-gray-500 mb-6">Enter your Faculty ID to continue</p>

    <form id="faculty-login-form" class="space-y-4">
      <input
        id="faculty-id"
        type="text"
        placeholder="Enter Faculty ID"
        class="w-full border rounded p-2 text-center"
        required
      />
      <button
        type="submit"
        class="w-full bg-green-600 text-white py-2 rounded hover:bg-green-700 transition"
      >
        Login
      </button>
    </form>

    <p id="login-msg" class="mt-4 text-sm text-red-600"></p>
  </div>

  <script type="module" src="./faculty-login.js"></script>
</body>
</html>
