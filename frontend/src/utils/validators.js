const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateLogin = ({ email, password }) => {
  const errors = {};

  if (!email.trim()) {
    errors.email = "Email is required";
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = "Enter a valid email address";
  }

  if (!password) {
    errors.password = "Password is required";
  }

  return errors;
};

export const validateRegister = ({ name, email, password, confirmPassword }) => {
  const errors = {};

  if (!name.trim()) {
    errors.name = "Full name is required";
  } else if (name.trim().length < 2) {
    errors.name = "Name must be at least 2 characters";
  }

  if (!email.trim()) {
    errors.email = "Email is required";
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = "Enter a valid email address";
  }

  if (!password) {
    errors.password = "Password is required";
  } else if (password.length < 6) {
    errors.password = "Password must be at least 6 characters";
  }

  if (confirmPassword !== password) {
    errors.confirmPassword = "Passwords do not match";
  }

  return errors;
};

export const validateForgotPassword = ({ email }) => {
  const errors = {};

  if (!email.trim()) {
    errors.email = "Email is required";
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = "Enter a valid email address";
  }

  return errors;
};

export const validateResetPassword = ({ password, confirmPassword }) => {
  const errors = {};

  if (!password) {
    errors.password = "New password is required";
  } else if (password.length < 6) {
    errors.password = "Password must be at least 6 characters";
  }

  if (confirmPassword !== password) {
    errors.confirmPassword = "Passwords do not match";
  }

  return errors;
};

export const validateBookForm = ({
  title,
  author,
  description,
  category,
  formats,
  availableCopies,
  coverFile,
}) => {
  const errors = {};

  if (!title.trim()) errors.title = "Book title is required";
  if (!author.trim()) errors.author = "Author name is required";

  if (!description.trim()) {
    errors.description = "Description is required";
  } else if (description.trim().length < 10) {
    errors.description = "Description should be at least 10 characters";
  }

  if (!category) errors.category = "Select a category";

  if (!formats || formats.length === 0) {
    errors.formats = "Select at least one format";
  }

  const copies = Number(availableCopies);
  if (availableCopies === "" || Number.isNaN(copies) || copies < 0) {
    errors.availableCopies = "Enter 0 or a positive number of copies";
  }

  if (!coverFile) {
    errors.coverFile = "Please choose a cover image file";
  } else if (!["image/jpeg", "image/png", "image/webp", "image/svg+xml"].includes(coverFile.type)) {
    errors.coverFile = "Only JPEG, PNG, WEBP, or SVG images are allowed";
  } else if (coverFile.size > 5 * 1024 * 1024) {
    errors.coverFile = "Image must be smaller than 5MB";
  }

  return errors;
};
