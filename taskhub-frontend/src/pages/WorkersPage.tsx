import React, { useEffect, useState } from 'react';
import { workerService } from '../services/workerService';
import { WorkerProfile } from '../types';
import { Star, CheckCircle, Clock } from 'lucide-react';

export const WorkersPage: React.FC = () => {
  const [workers, setWorkers] = useState<WorkerProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    workerService.getApprovedWorkers({ size: 12 }).then((res) => {
      if (res.success) setWorkers(res.data.content);
      setIsLoading(false);
    });
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-gray-900">Verified Service Workers</h1>
        <p className="text-sm text-gray-600 mt-1">
          Browse vetted professionals with verified experience and client ratings
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 bg-gray-200 rounded-2xl"></div>
          ))}
        </div>
      ) : workers.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-200">
          <p className="text-gray-500">No approved workers available currently.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {workers.map((worker) => (
            <div key={worker.id} className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold flex items-center justify-center text-lg">
                      {worker.fullName.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 flex items-center gap-1.5">
                        {worker.fullName}
                        <CheckCircle className="w-4 h-4 text-blue-600" />
                      </h3>
                      <p className="text-xs text-gray-500">{worker.experienceYears || 0} years experience</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 bg-amber-50 px-2 py-1 rounded-lg text-amber-700 text-xs font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{worker.averageRating.toFixed(1)}</span>
                    <span className="text-amber-500 font-normal">({worker.totalReviews})</span>
                  </div>
                </div>

                <p className="text-xs text-gray-600 mt-4 line-clamp-3">
                  {worker.bio || 'Professional marketplace service provider.'}
                </p>

                {worker.skills && worker.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-4">
                    {worker.skills.slice(0, 4).map((skill, idx) => (
                      <span key={idx} className="text-[11px] font-medium bg-gray-100 text-gray-700 px-2.5 py-0.5 rounded-full">
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-gray-100 mt-5 flex items-center justify-between text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {worker.totalCompletedOrders} completed orders
                </span>
                <span className="font-medium text-emerald-600">Available</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
