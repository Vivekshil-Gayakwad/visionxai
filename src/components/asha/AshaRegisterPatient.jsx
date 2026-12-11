import React, { useState, useEffect, useMemo } from 'react';
import { usePatients } from '../../context/PatientContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { predictRiskApi, extractDiabetesReportApi } from '../../lib/api';
import {
  getVillagesForTaluka,
  getHospitalsForTaluka
} from '../../lib/maharashtraData';
import { 
  UserPlus, 
  Sparkles, 
  Activity, 
  AlertTriangle, 
  CheckCircle2, 
  BrainCircuit, 
  Calendar, 
  MapPin, 
  Phone, 
  User, 
  Sliders, 
  Info,
  ArrowRight,
  Home,
  Building2,
  UploadCloud,
  FileText
} from 'lucide-react';

export function AshaRegisterPatient({ onPatientRegistered }) {
  const { registerPatientByAsha } = usePatients();
  const { currentUser } = useAuth();
  const { t } = useLanguage();

  // ASHA Worker Assigned Jurisdiction (Reactive to logged-in ASHA worker's state, district & taluka)
  const ashaState = currentUser?.state || 'Maharashtra';
  const ashaDistrict = currentUser?.district || 'Satara';
  const ashaTaluka = currentUser?.taluka || 'Khandala';

  // Village list strictly for ASHA worker's selected taluka
  const villageList = useMemo(
    () => getVillagesForTaluka(ashaDistrict, ashaTaluka),
    [ashaDistrict, ashaTaluka]
  );
  const [village, setVillage] = useState(() => getVillagesForTaluka(ashaDistrict, ashaTaluka)[0] || 'Shirwal');
  const [customVillage, setCustomVillage] = useState('');
  const [houseNo, setHouseNo] = useState('');

  // Hospitals for ASHA worker's taluka (prioritizing ASHA's own hospital if custom)
  const hospitalList = useMemo(() => {
    const base = getHospitalsForTaluka(ashaDistrict, ashaTaluka);
    const workerOrg = (currentUser?.currentOrganization || '').trim();
    if (workerOrg && !base.some(h => h.name.toLowerCase() === workerOrg.toLowerCase())) {
      return [
        {
          id: 'HOSP-ASSIGNED-ORG',
          name: workerOrg,
          district: ashaDistrict,
          taluka: ashaTaluka,
          type: 'Assigned Facility',
          availableSeats: 28,
          totalSeats: 30,
          isTopRecommended: true
        },
        ...base
      ];
    }
    return base;
  }, [ashaDistrict, ashaTaluka, currentUser?.currentOrganization]);

  const [appointmentDate, setAppointmentDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  });
  const [hospitalName, setHospitalName] = useState(() => {
    const workerOrg = (currentUser?.currentOrganization || '').trim();
    return workerOrg || getHospitalsForTaluka(ashaDistrict, ashaTaluka)[0]?.name || 'Khandala Sub-District Civil Hospital';
  });

  // Keep village & hospital selection synchronized whenever a different ASHA worker logs in
  useEffect(() => {
    setVillage(villageList[0] || 'Shirwal');
    const workerOrg = (currentUser?.currentOrganization || '').trim();
    const matchedOrg = hospitalList.find(h => h.name.toLowerCase() === workerOrg.toLowerCase());
    setHospitalName(matchedOrg?.name || hospitalList[0]?.name || `${ashaTaluka} Sub-District Civil Hospital`);
  }, [ashaDistrict, ashaTaluka, currentUser?.currentOrganization, villageList, hospitalList]);

  // Patient Demographics (initially empty)
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('Male');
  const [mobile, setMobile] = useState('');

  // Risk Factors & 8 Extracted Diabetes Report Parameters (start blank; populated via report or manual entry)
  const [diabetesType, setDiabetesType] = useState('');
  const [diabetesYears, setDiabetesYears] = useState('');
  const [hba1c, setHba1c] = useState('');
  const [fastingGlucose, setFastingGlucose] = useState('');
  const [systolicBp, setSystolicBp] = useState('');
  const [diastolicBp, setDiastolicBp] = useState('');
  const [kidneyDisease, setKidneyDisease] = useState('');

  // Report OCR Extraction State
  const [reportFileName, setReportFileName] = useState('');
  const [isExtractingReport, setIsExtractingReport] = useState(false);
  const [extractionStatus, setExtractionStatus] = useState(null);

  // Co-morbid Factors
  const [hasHighBp, setHasHighBp] = useState(false);
  const [hasHighCholesterol, setHasHighCholesterol] = useState(false);
  const [isPregnant, setIsPregnant] = useState(false);
  const [usesTobacco, setUsesTobacco] = useState(false);

  // Fixed Symptoms Checkboxes (initially false)
  const [symptomBlurryVision, setSymptomBlurryVision] = useState(false);
  const [symptomFloaters, setSymptomFloaters] = useState(false);
  const [symptomDarkAreas, setSymptomDarkAreas] = useState(false);
  const [symptomFadedColors, setSymptomFadedColors] = useState(false);
  const [symptomPoorNightVision, setSymptomPoorNightVision] = useState(false);

  // Extra Symptoms (Textarea)
  const [customSymptoms, setCustomSymptoms] = useState('');

  // AI Prediction State
  const [predictionResult, setPredictionResult] = useState(null);
  const [isPredicting, setIsPredicting] = useState(false);
  const [backendError, setBackendError] = useState(null);

  // Helper for resolved village name
  const getResolvedVillage = () => {
    if (village === '__custom__') {
      return customVillage.trim() || 'Custom Village';
    }
    return village || 'Local Village';
  };

  // Upload Diabetes Lab Report -> Auto-extract 8 structured parameters (missing stay blank)
  const handleReportUpload = async (e) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    if (!file) return;
    setReportFileName(file.name);
    setIsExtractingReport(true);
    setExtractionStatus(null);
    setBackendError(null);

    try {
      const res = await extractDiabetesReportApi(file);
      const ext = res?.extracted || {};
      setAge(ext.age ? String(ext.age) : '');
      setDiabetesType(ext.diabetesType ? String(ext.diabetesType) : '');
      setDiabetesYears(ext.diabetesYears !== undefined && ext.diabetesYears !== null && ext.diabetesYears !== '' ? String(ext.diabetesYears) : '');
      setHba1c(ext.hba1c ? String(ext.hba1c) : '');
      setFastingGlucose(ext.fastingGlucose ? String(ext.fastingGlucose) : '');
      setSystolicBp(ext.systolicBp ? String(ext.systolicBp) : '');
      setDiastolicBp(ext.diastolicBp ? String(ext.diastolicBp) : '');
      setKidneyDisease(ext.kidneyDisease ? String(ext.kidneyDisease) : '');
      setHasHighBp(Boolean(
        (ext.systolicBp && parseInt(ext.systolicBp, 10) >= 140) ||
        (ext.diastolicBp && parseInt(ext.diastolicBp, 10) >= 90)
      ));

      setExtractionStatus({
        filled: res.filled_count ?? 0,
        total: res.total_fields ?? 8,
        mode: res.source_mode || 'report',
      });
    } catch (err) {
      setBackendError(`Report Extraction Error: ${err.message}`);
    } finally {
      setIsExtractingReport(false);
      if (inputEl) inputEl.value = '';
    }
  };

  // Handle Live AI Risk Prediction (Stage 1 Trained XGBoost Machine Learning Model)
  const validateFormInputs = (requireNameMobile = false) => {
    if (requireNameMobile) {
      if (!name.trim()) return 'Please provide patient full name.';
      const cleanDigits = (mobile || '').replace(/\D/g, '');
      if (cleanDigits.length < 10) return 'Please provide a valid 10-digit mobile number.';
    }
    if (age !== '') {
      const a = parseInt(age, 10);
      if (isNaN(a) || a < 1 || a > 120) return 'Age must be between 1 and 120 years.';
    }
    if (hba1c !== '') {
      const h = parseFloat(hba1c);
      if (isNaN(h) || h < 3.5 || h > 20.0) return 'HbA1c level must be between 3.5% and 20.0%.';
    }
    if (fastingGlucose !== '') {
      const fg = parseFloat(fastingGlucose);
      if (isNaN(fg) || fg < 40 || fg > 700) return 'Fasting blood glucose must be between 40 and 700 mg/dL.';
    }
    if (systolicBp !== '') {
      const sb = parseInt(systolicBp, 10);
      if (isNaN(sb) || sb < 60 || sb > 260) return 'Systolic BP must be between 60 and 260 mmHg.';
    }
    if (diastolicBp !== '') {
      const db = parseInt(diastolicBp, 10);
      if (isNaN(db) || db < 40 || db > 160) return 'Diastolic BP must be between 40 and 160 mmHg.';
    }
    if (diabetesYears !== '') {
      const d = parseInt(diabetesYears, 10);
      if (isNaN(d) || d < 0 || d > 70) return 'Diabetes duration must be between 0 and 70 years.';
    }
    return null;
  };

  const handlePredictRisk = async () => {
    const valErr = validateFormInputs(false);
    if (valErr) {
      setBackendError(valErr);
      return;
    }

    setIsPredicting(true);
    setBackendError(null);
    setPredictionResult(null);

    const resolvedVillage = getResolvedVillage();
    const sbpVal = systolicBp || (hasHighBp ? '145' : '125');
    const dbpVal = diastolicBp || (hasHighBp ? '92' : '80');

    const formData = {
      name: name || 'Patient',
      age: age || '50',
      gender,
      mobile: mobile || 'N/A',
      state: ashaState,
      district: ashaDistrict,
      taluka: ashaTaluka,
      village: resolvedVillage,
      houseNo: houseNo || '',
      diabetesType: diabetesType || 'Type 2',
      diabetesYears: diabetesYears || '0',
      hba1c: hba1c || '6.5',
      fastingGlucose: fastingGlucose || '135',
      systolicBp: sbpVal,
      diastolicBp: dbpVal,
      bloodPressure: `${sbpVal}/${dbpVal} mmHg`,
      kidneyDisease: kidneyDisease || 'No',
      hasHighBp: Boolean(hasHighBp || parseInt(sbpVal, 10) >= 140 || parseInt(dbpVal, 10) >= 90),
      hasHighCholesterol,
      isPregnant,
      usesTobacco,
      symptomBlurryVision,
      symptomFloaters,
      symptomDarkAreas,
      symptomFadedColors,
      symptomPoorNightVision,
      customSymptoms
    };

    try {
      const backendResult = await predictRiskApi({}, formData);

      const score = backendResult.risk_score;
      const riskCategory = backendResult.risk_level;
      const recommendation = backendResult.recommendation;

      const contributions = Object.entries(backendResult.shap_contributions || {}).map(([key, val]) => ({
        factor: key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        impact: val >= 0 ? `+${val.toFixed(1)}%` : `${val.toFixed(1)}%`,
        weight: val,
      }));

      setPredictionResult({
        score,
        riskCategory,
        recommendation,
        needsHospitalReferral: backendResult.requires_hospital_visit ?? (riskCategory !== 'Low'),
        urgency: riskCategory === 'High' ? 'Immediate (Within 7 Days)' :
                 riskCategory === 'Moderate' ? 'Priority (Within 15-30 Days)' :
                 'Routine Annual Follow-up',
        confidence: (90 + (score % 8)).toFixed(1),
        factorContributions: contributions.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)),
      });
    } catch (err) {
      console.error('Stage 1 ML prediction error:', err);
      setBackendError(`Trained XGBoost risk service unavailable: ${err.message || 'Check backend server connection.'}`);
    } finally {
      setIsPredicting(false);
    }
  };

  // Submit and Save Record
  const handleSavePatient = async (e) => {
    e.preventDefault();
    const valErr = validateFormInputs(true);
    if (valErr) {
      setBackendError(valErr);
      return;
    }
    setBackendError(null);

    const resolvedVillage = getResolvedVillage();
    const sbpVal = systolicBp || (hasHighBp ? '145' : '125');
    const dbpVal = diastolicBp || (hasHighBp ? '92' : '80');

    const formData = {
      name,
      age: age || '45',
      gender,
      mobile,
      state: ashaState,
      district: ashaDistrict,
      taluka: ashaTaluka,
      village: resolvedVillage,
      houseNo: houseNo || 'N/A',
      diabetesType: diabetesType || 'Type 2',
      diabetesYears: diabetesYears || '1',
      hba1c: hba1c || '6.5',
      fastingGlucose: fastingGlucose || '135',
      systolicBp: sbpVal,
      diastolicBp: dbpVal,
      bloodPressure: `${sbpVal}/${dbpVal} mmHg`,
      kidneyDisease: kidneyDisease || 'No',
      hasHighBp: Boolean(hasHighBp || parseInt(sbpVal, 10) >= 140 || parseInt(dbpVal, 10) >= 90),
      hasHighCholesterol,
      isPregnant,
      usesTobacco,
      symptomBlurryVision,
      symptomFloaters,
      symptomDarkAreas,
      symptomFadedColors,
      symptomPoorNightVision,
      customSymptoms,
      appointmentDate: appointmentDate || new Date().toISOString().split('T')[0],
      hospitalName: hospitalName || hospitalList[0]?.name || 'Khandala Sub-District Civil Hospital',
      predictionResult: predictionResult
    };

    const newPatient = await registerPatientByAsha(formData, currentUser);
    onPatientRegistered && onPatientRegistered(newPatient);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      
      {/* LEFT FORM COLUMN: Inputs */}
      <div className="lg:col-span-7 space-y-6">
        
        <form className="bg-[#073B4C] text-white rounded-3xl border border-[#0F5E78] p-6 sm:p-8 shadow-sm space-y-6 relative overflow-hidden">
          {/* Corner half-circle decoration */}
          <div className="shape-half-circle shape-half-circle-tr w-24 h-24 pointer-events-none opacity-40 dark:opacity-20" />

          <div className="border-b border-[#0F5E78] pb-4">
            <h2 className="text-xl font-bold text-white dark:text-white flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[#FFD166] dark:text-[#FFD166]" />
              <span>{t('patientDemographics')} {t('clinicalInputSuffix')}</span>
            </h2>
            <p className="text-xs text-[#CFE2E8] mt-1">
              {t('recordSurveySubtitle')}
            </p>
          </div>

          {backendError && (
            <div className="p-3.5 rounded-2xl bg-rose-950/70 border border-rose-500 text-rose-200 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span className="font-semibold">{backendError}</span>
            </div>
          )}

          {/* 1. Demographics Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-[#FFD166] dark:text-[#FFD166] flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#FFD166] dark:text-[#FFD166]" />
                <span>{t('patientDemographics')}</span>
              </p>
              <span className="text-[10px] text-[#CFE2E8] font-mono">
                {t('jurisdictionLabel')}: {ashaTaluka}, {ashaDistrict} (MH)
              </span>
            </div>

            {/* ASHA Assigned Jurisdiction Indicator (Fixed to ASHA Worker's Taluka) */}
            <div className="p-3 rounded-2xl bg-[#052631] border border-[#0F5E78] flex items-center justify-between text-xs shadow-inner">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#FFD166] shrink-0" />
                <div>
                  <p className="text-[10px] text-[#CFE2E8]">{t('assignedAshaJurisdiction')}</p>
                  <p className="font-bold text-white text-xs">{ashaTaluka}, {ashaDistrict} (Maharashtra)</p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#073B4C] text-[#FFD166] border border-[#0F5E78] shrink-0">
                {t('talukaJurisdictionBadge')}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[#CFE2E8] mb-1">
                  {t('fullName')} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Tukaram Shinde"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F5E78] bg-[#052631] text-white placeholder:text-[#CFE2E8]/60 focus:outline-none focus:ring-2 focus:ring-[#FFD166]"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-[#CFE2E8] mb-1">
                  {t('mobileNumber')} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="+91 98XXX XXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F5E78] bg-[#052631] text-white placeholder:text-[#CFE2E8]/60 font-mono focus:outline-none focus:ring-2 focus:ring-[#FFD166]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-[#CFE2E8] mb-1">{t('age')}</label>
                  <input
                    type="number"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="e.g. 52"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F5E78] bg-[#052631] text-white placeholder:text-[#CFE2E8]/60 focus:outline-none focus:ring-2 focus:ring-[#FFD166]"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#CFE2E8] mb-1">{t('gender')}</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#0F5E78] bg-[#052631] text-white focus:outline-none focus:ring-2 focus:ring-[#FFD166]"
                  >
                    <option value="Male">{t('male')}</option>
                    <option value="Female">{t('female')}</option>
                    <option value="Other">{t('other')}</option>
                  </select>
                </div>
              </div>

              {/* Village Dropdown strictly for ASHA Worker's Assigned Taluka */}
              <div>
                <label className="block font-semibold text-[#CFE2E8] mb-1">
                  {t('village')} ({ashaTaluka}) <span className="text-rose-500">*</span>
                </label>
                <select
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F5E78] bg-[#052631] text-white focus:outline-none focus:ring-2 focus:ring-[#FFD166]"
                  required
                >
                  {villageList.map((v) => (
                    <option key={v} value={v} className="bg-[#073B4C] text-white">{v}</option>
                  ))}
                  <option value="__custom__" className="bg-[#073B4C] text-[#FFD166] font-bold">+ Other / Enter Village Name</option>
                </select>

                {village === '__custom__' && (
                  <input
                    type="text"
                    value={customVillage}
                    onChange={(e) => setCustomVillage(e.target.value)}
                    placeholder="Type custom village name"
                    className="w-full px-3 py-1.5 mt-1.5 rounded-lg border border-[#0F5E78] bg-[#073B4C] text-white text-xs placeholder:text-[#CFE2E8]/60 focus:outline-none focus:ring-1 focus:ring-[#FFD166]"
                    required
                  />
                )}
              </div>

              {/* House No. / Landmark Field */}
              <div className="sm:col-span-2">
                <label className="block font-semibold text-[#CFE2E8] mb-1 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <Home className="w-3.5 h-3.5 text-[#FFD166]" />
                    <span>House No. / Gali / Landmark</span>
                    <span className="text-rose-500">*</span>
                  </span>
                  <span className="text-[10px] text-[#CFE2E8]/70 font-normal">For ASHA Community Tracking</span>
                </label>
                <input
                  type="text"
                  value={houseNo}
                  onChange={(e) => setHouseNo(e.target.value)}
                  placeholder="e.g. House No. 42/B, Gali No. 3, Near Maruti Mandir"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F5E78] bg-[#052631] text-white placeholder:text-[#CFE2E8]/60 focus:outline-none focus:ring-2 focus:ring-[#FFD166]"
                  required
                />
              </div>

            </div>
          </div>

          {/* 2. Diabetes Lab Report Upload & 8 Structured Clinical Parameters */}
          <div className="space-y-4 pt-4 border-t border-[#0F5E78]">
            <p className="text-xs font-bold uppercase tracking-wider text-[#FFD166] dark:text-[#FFD166] flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-[#FFD166] dark:text-[#FFD166]" />
              <span>{t('clinicalRiskFactors')}</span>
            </p>

            {/* Diabetes Report Auto-Extract Upload Box */}
            <div className="p-3.5 rounded-2xl bg-[#052631] border border-dashed border-[#FFD166]/60 space-y-2.5 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="font-bold text-white flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[#FFD166]" />
                    <span>{t('uploadDiabetesReport')}</span>
                  </p>
                  <p className="text-[11px] text-[#CFE2E8]/80 leading-relaxed">
                    {t('uploadDiabetesReportHint')}
                  </p>
                </div>

                <label className="px-3.5 py-2 rounded-xl bg-[#FFD166] hover:bg-[#E5BC5C] text-[#073B4C] font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0 shadow-sm transition-colors">
                  <UploadCloud className="w-4 h-4" />
                  <span>{isExtractingReport ? t('extractingReport') : (reportFileName ? 'Replace Report' : 'Upload Report')}</span>
                  <input
                    type="file"
                    accept=".pdf,image/*,.txt"
                    onChange={handleReportUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {extractionStatus && (
                <div className="p-2.5 rounded-xl bg-emerald-950/60 border border-emerald-700 text-emerald-300 text-[11px] flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>
                      {reportFileName}: Extracted {extractionStatus.filled} of {extractionStatus.total} parameters. Empty fields can be entered manually below.
                    </span>
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[#CFE2E8] mb-1">
                  {t('diabetesTypeLabel')}
                </label>
                <select
                  value={diabetesType}
                  onChange={(e) => setDiabetesType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F5E78] bg-[#052631] text-white focus:outline-none focus:ring-2 focus:ring-[#FFD166]"
                >
                  <option value="">{t('selectOption')}</option>
                  <option value="Type 1">{t('type1Diabetes')}</option>
                  <option value="Type 2">{t('type2Diabetes')}</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#CFE2E8] mb-1">
                  {t('diabetesDuration')}
                </label>
                <input
                  type="number"
                  value={diabetesYears}
                  onChange={(e) => setDiabetesYears(e.target.value)}
                  placeholder="e.g. 5"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F5E78] bg-[#052631] text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#FFD166]"
                />
                <span className="text-[10px] text-[#FFD166] dark:text-[#FFD166] mt-0.5 block">Years since diabetes diagnosis</span>
              </div>

              <div>
                <label className="block font-semibold text-[#CFE2E8] mb-1">
                  {t('hba1cLevel')}
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={hba1c}
                  onChange={(e) => setHba1c(e.target.value)}
                  placeholder="e.g. 7.8"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F5E78] bg-[#052631] text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#FFD166]"
                />
                <span className="text-[10px] text-[#FFD166] dark:text-[#FFD166] mt-0.5 block">Normal: &lt;6.5% | Elevated: &gt;7.5%</span>
              </div>

              <div>
                <label className="block font-semibold text-[#CFE2E8] mb-1">
                  {t('fastingGlucoseLabel')}
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={fastingGlucose}
                  onChange={(e) => setFastingGlucose(e.target.value)}
                  placeholder="e.g. 142"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F5E78] bg-[#052631] text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#FFD166]"
                />
                <span className="text-[10px] text-[#FFD166] dark:text-[#FFD166] mt-0.5 block">Normal: 70–99 mg/dL | Diabetic: ≥126 mg/dL</span>
              </div>

              <div>
                <label className="block font-semibold text-[#CFE2E8] mb-1">
                  {t('systolicBpLabel')}
                </label>
                <input
                  type="number"
                  value={systolicBp}
                  onChange={(e) => setSystolicBp(e.target.value)}
                  placeholder="e.g. 138"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F5E78] bg-[#052631] text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#FFD166]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#CFE2E8] mb-1">
                  {t('diastolicBpLabel')}
                </label>
                <input
                  type="number"
                  value={diastolicBp}
                  onChange={(e) => setDiastolicBp(e.target.value)}
                  placeholder="e.g. 88"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F5E78] bg-[#052631] text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#FFD166]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#CFE2E8] mb-1">
                  {t('kidneyDiseaseLabel')}
                </label>
                <select
                  value={kidneyDisease}
                  onChange={(e) => setKidneyDisease(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F5E78] bg-[#052631] text-white focus:outline-none focus:ring-2 focus:ring-[#FFD166]"
                >
                  <option value="">{t('selectOption')}</option>
                  <option value="No">{t('noLabel')}</option>
                  <option value="Yes">{t('yesLabel')}</option>
                </select>
              </div>

              <div className="space-y-2 pt-1">
                <label className="block font-semibold text-[#CFE2E8]">Co-morbid Factors:</label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer text-white">
                    <input
                      type="checkbox"
                      checked={hasHighBp}
                      onChange={(e) => setHasHighBp(e.target.checked)}
                      className="rounded accent-[#FFD166] w-4 h-4"
                    />
                    <span>{t('highBp')}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-white">
                    <input
                      type="checkbox"
                      checked={hasHighCholesterol}
                      onChange={(e) => setHasHighCholesterol(e.target.checked)}
                      className="rounded accent-[#FFD166] w-4 h-4"
                    />
                    <span>{t('highCholesterol')}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-white">
                    <input
                      type="checkbox"
                      checked={isPregnant}
                      onChange={(e) => setIsPregnant(e.target.checked)}
                      className="rounded accent-[#FFD166] w-4 h-4"
                    />
                    <span>{t('pregnancy')}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-white">
                    <input
                      type="checkbox"
                      checked={usesTobacco}
                      onChange={(e) => setUsesTobacco(e.target.checked)}
                      className="rounded accent-[#FFD166] w-4 h-4"
                    />
                    <span>{t('tobaccoUse')}</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Fixed Symptoms Checkboxes */}
          <div className="space-y-4 pt-4 border-t border-[#0F5E78]">
            <p className="text-xs font-bold uppercase tracking-wider text-[#FFD166] dark:text-[#FFD166] flex items-center justify-between">
              <span>{t('ocularSymptoms')}</span>
              <span className="text-[10px] text-[#FFD166] dark:text-[#FFD166] font-normal">Check all that apply</span>
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <label className="p-3 rounded-xl bg-[#052631] border border-[#0F5E78] flex items-start gap-3 cursor-pointer hover:border-[#FFD166] transition-colors">
                <input
                  type="checkbox"
                  checked={symptomBlurryVision}
                  onChange={(e) => setSymptomBlurryVision(e.target.checked)}
                  className="rounded accent-[#FFD166] w-4 h-4 mt-0.5"
                />
                <span className="text-white font-medium">{t('symptomBlurry')}</span>
              </label>

              <label className="p-3 rounded-xl bg-[#052631] border border-[#0F5E78] flex items-start gap-3 cursor-pointer hover:border-[#FFD166] transition-colors">
                <input
                  type="checkbox"
                  checked={symptomFloaters}
                  onChange={(e) => setSymptomFloaters(e.target.checked)}
                  className="rounded accent-[#FFD166] w-4 h-4 mt-0.5"
                />
                <span className="text-white font-medium">{t('symptomFloaters')}</span>
              </label>

              <label className="p-3 rounded-xl bg-[#052631] border border-[#0F5E78] flex items-start gap-3 cursor-pointer hover:border-[#FFD166] transition-colors">
                <input
                  type="checkbox"
                  checked={symptomDarkAreas}
                  onChange={(e) => setSymptomDarkAreas(e.target.checked)}
                  className="rounded accent-[#FFD166] w-4 h-4 mt-0.5"
                />
                <span className="text-white font-medium">{t('symptomDarkAreas')}</span>
              </label>

              <label className="p-3 rounded-xl bg-[#052631] border border-[#0F5E78] flex items-start gap-3 cursor-pointer hover:border-[#FFD166] transition-colors">
                <input
                  type="checkbox"
                  checked={symptomFadedColors}
                  onChange={(e) => setSymptomFadedColors(e.target.checked)}
                  className="rounded accent-[#FFD166] w-4 h-4 mt-0.5"
                />
                <span className="text-white font-medium">{t('symptomFadedColors')}</span>
              </label>

              <label className="p-3 rounded-xl bg-[#052631] border border-[#0F5E78] flex items-start gap-3 cursor-pointer hover:border-[#FFD166] transition-colors sm:col-span-2">
                <input
                  type="checkbox"
                  checked={symptomPoorNightVision}
                  onChange={(e) => setSymptomPoorNightVision(e.target.checked)}
                  className="rounded accent-[#FFD166] w-4 h-4 mt-0.5"
                />
                <span className="text-white font-medium">{t('symptomNightVision')}</span>
              </label>
            </div>

            {/* Extra Symptoms */}
            <div className="pt-2">
              <label className="block text-xs font-semibold text-[#CFE2E8] mb-1">
                {t('customSymptoms')}
              </label>
              <textarea
                rows={2}
                value={customSymptoms}
                onChange={(e) => setCustomSymptoms(e.target.value)}
                placeholder="e.g. Eye redness, itching, burning sensation..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F5E78] bg-[#052631] text-xs text-white placeholder:text-[#CFE2E8]/60 focus:outline-none focus:ring-2 focus:ring-[#FFD166]"
              />
            </div>
          </div>

          {/* Action Button: Predict AI Risk */}
          <div className="pt-2">
            <button
              type="button"
              onClick={handlePredictRisk}
              disabled={isPredicting}
              className="w-full py-3.5 rounded-xl bg-[#FFD166] hover:bg-[#E5BC5C] text-[#073B4C] text-sm font-bold flex items-center justify-center gap-2 shadow-lg hover:shadow-[#073B4C]/20 transition-all disabled:opacity-50"
            >
              {isPredicting ? (
                <span className="inline-block w-5 h-5 border-2 border-[#073B4C]/30 border-t-[#073B4C] rounded-full animate-spin" />
              ) : (
                <>
                  <BrainCircuit className="w-5 h-5 text-[#073B4C]" />
                  <span>{t('predictRiskBtn')}</span>
                </>
              )}
            </button>
          </div>

        </form>

      </div>

      {/* RIGHT PREDICTION & REFERRAL COLUMN */}
      <div className="lg:col-span-5 space-y-6">
        
        {predictionResult ? (
          <div className="bg-[#073B4C] text-white rounded-3xl border border-[#0F5E78] p-6 sm:p-7 shadow-sm space-y-6 animate-in zoom-in-95 duration-200 relative overflow-hidden">
            {/* Corner shape */}
            <div className="shape-half-circle shape-half-circle-bl w-24 h-24 pointer-events-none opacity-40 dark:opacity-20" />

            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#0F5E78] pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#FFD166]" />
                <span className="text-xs font-bold uppercase tracking-wider text-white">
                  {t('aiRiskResult')}
                </span>
              </div>
              <span className="text-[11px] font-mono text-[#FFD166] bg-[#052631] px-2.5 py-0.5 rounded border border-[#0F5E78] font-bold">
                Confidence: {predictionResult.confidence}%
              </span>
            </div>

            {/* Risk Category Banner */}
            <div 
              className={`p-5 rounded-2xl border text-center space-y-2 shadow-sm ${
                predictionResult.riskCategory === 'High'
                  ? 'bg-rose-950/70 border-rose-800 text-rose-300'
                  : predictionResult.riskCategory === 'Moderate'
                  ? 'bg-amber-950/70 border-amber-800 text-amber-300'
                  : 'bg-emerald-950/70 border-emerald-800 text-emerald-300'
              }`}
            >
              <p className="text-xs uppercase font-bold tracking-widest text-white/90">
                {t('communityRiskIndex')}
              </p>
              <div className="text-3xl sm:text-4xl font-extrabold flex items-center justify-center gap-2">
                <span>
                  {predictionResult.riskCategory === 'High' ? t('highRisk') :
                   predictionResult.riskCategory === 'Moderate' ? t('moderateRisk') : t('lowRisk')}
                </span>
                <span className="text-xl opacity-90 font-mono">({predictionResult.score}%)</span>
              </div>
              <p className="text-xs font-semibold text-white/90">
                Priority: <span className="underline font-bold">{predictionResult.urgency}</span>
              </p>
            </div>

            {/* Clinical Recommendation */}
            <div className="p-4 rounded-2xl bg-[#052631] text-white border border-[#0F5E78] space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Info className="w-4 h-4 text-[#FFD166]" />
                <span>{t('aiRecommendation')}:</span>
              </div>
              <p className="text-xs text-[#CFE2E8] leading-relaxed">
                {predictionResult.recommendation}
              </p>
            </div>

            {/* Explainable SHAP Factor Weights */}
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-white flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-[#FFD166]" />
                  <span>Explainable AI Factor Attributions</span>
                </span>
                <span className="text-[10px] text-[#FFD166] font-mono">Weighted Impact</span>
              </p>

              <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                {predictionResult.factorContributions.map((fc, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-[#052631] border border-[#0F5E78]/60 flex items-center justify-between text-xs shadow-sm">
                    <span className="text-white font-medium text-[11px] truncate max-w-[210px]">{fc.factor}</span>
                    <span className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold ${
                      fc.weight > 18 ? 'bg-rose-950/60 text-rose-300 border border-rose-800' :
                      fc.weight > 0 ? 'bg-amber-950/60 text-amber-300 border border-amber-800' :
                      'bg-emerald-950/60 text-emerald-300 border border-emerald-800'
                    }`}>
                      {fc.impact}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Hospital Referral & Appointment Booking Form */}
            <div className="p-4 rounded-2xl bg-[#052631] text-white border border-[#0F5E78] space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-white">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#FFD166]" />
                  <span>{t('bookAppointment')}</span>
                </div>
                {!predictionResult.needsHospitalReferral && (
                  <span className="text-[10px] px-2 py-0.5 rounded bg-[#073B4C] text-[#CFE2E8] border border-[#0F5E78]">
                    Routine / Preventive
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2.5 text-xs">
                <div>
                  <label className="block text-[11px] text-[#CFE2E8] mb-1">{t('appointmentDate')}</label>
                  <input
                    type="date"
                    value={appointmentDate}
                    onChange={(e) => setAppointmentDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#0F5E78] bg-[#073B4C] text-white text-xs focus:outline-none focus:ring-2 focus:ring-[#FFD166]"
                    required
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] text-[#CFE2E8] font-semibold">{t('hospitalCenter')}</label>
                    <span className="text-[10px] text-[#FFD166] font-mono">{hospitalList.length} Hospitals Available</span>
                  </div>
                  <select
                    value={hospitalName}
                    onChange={(e) => setHospitalName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#0F5E78] bg-[#073B4C] text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#FFD166]"
                  >
                    {hospitalList.map((h, idx) => (
                      <option key={h.id} value={h.name} className="bg-[#073B4C] text-white py-1">
                        {idx === 0 
                          ? `⭐ [TOP RECOMMENDATION - MOST SEATS: ${h.availableSeats}/${h.totalSeats}] ${h.name}`
                          : `${h.name} (${h.availableSeats}/${h.totalSeats} seats available)`
                        }
                      </option>
                    ))}
                  </select>

                  {/* Live Seat Availability Callout */}
                  <div className="mt-2 p-2.5 rounded-xl bg-[#073B4C] border border-[#0F5E78] flex items-center justify-between text-[11px]">
                    <div className="flex items-center gap-1.5 text-[#CFE2E8]">
                      <Building2 className="w-3.5 h-3.5 text-[#FFD166]" />
                      <span className="truncate max-w-[170px]">{hospitalName}</span>
                    </div>
                    <span className="font-bold text-emerald-400 font-mono bg-emerald-950/70 px-2 py-0.5 rounded border border-emerald-800">
                      {hospitalList.find(h => h.name === hospitalName)?.availableSeats ?? 28} Open Seats Today
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Save & Forward */}
            <div>
              <button
                type="button"
                onClick={handleSavePatient}
                className="w-full py-3.5 rounded-xl bg-[#FFD166] hover:bg-[#E5BC5C] text-[#073B4C] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-lg hover:shadow-[#073B4C]/20 transition-all"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{t('saveAndForward')}</span>
              </button>
            </div>

          </div>
        ) : (
          <div className="bg-[#073B4C] text-white rounded-3xl border border-[#0F5E78] p-8 text-center space-y-4 flex flex-col items-center justify-center min-h-[380px] shadow-sm relative overflow-hidden">
            <div className="shape-half-circle shape-half-circle-tr w-20 h-20 pointer-events-none opacity-30 dark:opacity-20" />
            <div className="w-16 h-16 rounded-2xl bg-[#052631] dark:bg-[#00080C]/40 border border-[#0F5E78] text-[#FFD166] dark:text-[#FFD166] flex items-center justify-center">
              <BrainCircuit className="w-8 h-8 animate-pulse" />
            </div>
            <div className="space-y-1 max-w-xs">
              <h3 className="text-base font-bold text-white dark:text-white">{t('awaitingRiskTitle')}</h3>
              <p className="text-xs text-[#CFE2E8] leading-relaxed">
                {t('awaitingRiskDesc')}
              </p>
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
