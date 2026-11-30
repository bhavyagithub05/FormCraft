
const Response = require('../models/Response');
const Form = require('../models/Form');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const useSupabase = process.env.NODE_ENV === 'production';
let supabase;
let storageBucket;

if (useSupabase) {
  const { createClient } = require('@supabase/supabase-js');
  const requiredEnv = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_STORAGE_BUCKET'];
  const missingEnv = requiredEnv.filter((name) => !process.env[name]);

  if (missingEnv.length > 0) {
    throw new Error(`Missing required Supabase environment variables: ${missingEnv.join(', ')}`);
  }

  supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    }
  );
  storageBucket = process.env.SUPABASE_STORAGE_BUCKET;
}

// 1. POST: Save a new user response
const saveResponse = async (req, res) => {
  const uploadedPaths = [];
  const localFilePaths = (req.files || []).map((file) => file.path).filter(Boolean);
  let failureStatus = 500;
  let failureMessage = 'Failed to save response';

  try {
    const { formId } = req.body;
    const form = await Form.findById(formId).select('isActive');

    if (!form) {
      failureStatus = 404;
      failureMessage = 'Form not found';
      throw new Error(failureMessage);
    }

    if (form.isActive === false) {
      failureStatus = 410;
      failureMessage = 'This form is inactive';
      throw new Error(failureMessage);
    }

    // Get all submitted answers
    let combinedAnswers = { ...req.body };

    // Remove formId from answers
    delete combinedAnswers.formId;

    if (req.files) {
      for (const file of req.files) {
        const extension = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
        let storagePath;

        if (useSupabase) {
          storagePath = `${crypto.randomBytes(16).toString('hex')}${extension}`;
          const { error: uploadError } = await supabase.storage
            .from(storageBucket)
            .upload(storagePath, file.buffer, {
              contentType: file.mimetype,
              upsert: false
            });

          if (uploadError) {
            throw uploadError;
          }

          uploadedPaths.push(storagePath);
        } else {
          storagePath = file.filename;
        }

        combinedAnswers[file.fieldname] = {
          storagePath,
          fileName: file.originalname,
          contentType: file.mimetype,
          storageProvider: useSupabase ? 'supabase' : 'local'
        };
      }
    }

    // Create new response
    const newResponse = new Response({
      formId,
      answers: combinedAnswers
    });

    await newResponse.save();

    res.status(201).json({
      message: 'Response saved successfully!'
    });

  } catch (error) {
    if (error.name === 'CastError') {
      failureStatus = 404;
      failureMessage = 'Form not found';
    }

    if (failureStatus === 500) {
      console.error('Error saving response:', error);
    }

    if (useSupabase && uploadedPaths.length > 0) {
      try {
        const { error: cleanupError } = await supabase.storage
          .from(storageBucket)
          .remove(uploadedPaths);

        if (cleanupError) {
          console.error('Error cleaning up uploaded files:', cleanupError);
        }
      } catch (cleanupError) {
        console.error('Error cleaning up uploaded files:', cleanupError);
      }
    }

    if (!useSupabase) {
      for (const filePath of localFilePaths) {
        try {
          await fs.promises.unlink(filePath);
        } catch (cleanupError) {
          console.error('Error cleaning up uploaded file:', cleanupError);
        }
      }
    }

    res.status(failureStatus).json({
      error: failureMessage
    });
  }
};


// 2. GET: Fetch all responses for a specific form
const getResponsesByForm = async (req, res) => {
  try {
    const responses = await Response.find({
      formId: req.params.formId
    }).sort({
      submittedAt: -1
    });

    const responsesWithFileUrls = await Promise.all(responses.map(async (response) => {
      const responseData = response.toObject();

      for (const [fieldId, answer] of Object.entries(responseData.answers || {})) {
        if (answer && typeof answer === 'object' && answer.storagePath && answer.storageProvider === 'supabase') {
          const { data, error } = await supabase.storage
            .from(storageBucket)
            .createSignedUrl(answer.storagePath, 60 * 60);

          if (error || !data?.signedUrl) {
            throw error || new Error('Supabase did not return a signed URL');
          }

          responseData.answers[fieldId] = {
            ...answer,
            signedUrl: data.signedUrl
          };
        } else if (answer && typeof answer === 'object' && answer.storagePath && answer.storageProvider === 'local') {
          responseData.answers[fieldId] = {
            ...answer,
            signedUrl: `${req.protocol}://${req.get('host')}/uploads/${encodeURIComponent(answer.storagePath)}`
          };
        }
      }

      return responseData;
    }));

    res.status(200).json(responsesWithFileUrls);

  } catch (error) {
    console.error('Error fetching responses:', error);

    res.status(500).json({
      error: 'Failed to fetch responses'
    });
  }
};


// Export controller functions
module.exports = {
  saveResponse,
  getResponsesByForm
};
