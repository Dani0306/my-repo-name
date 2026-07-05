// * Handle error

export const handleError = (res, error, message) => {
  console.log(error.message);
  return res.status(400).json({ error: error.message, message });
};

// * Handle Success

export const success = (res, result) => {
  return res.status(200).json(result);
};
